const privatePhonicsPointer = 'wordgarden-private-ipa.json';
const privatePhonicsChunkSize = 650000;
const privatePhonicsMaxBytes = 8 * 1024 * 1024;
let privatePhonicsAccount = null;
let privatePhonicsRecord = null;
let privatePhonicsTask = Promise.resolve();
let privatePhonicsRetryAfter = 0;
let privatePhonicsEpoch = 0;

function queuePrivatePhonics(task) {
  const next = privatePhonicsTask.then(task);
  privatePhonicsTask = next.catch(() => {});
  return next;
}

function applyPrivatePhonicsRecord(record) {
  privatePhonicsRecord = record;
  setPrivatePhonicsPack(record?.clips);
  updatePrivatePhonicsStatus();
}

function writePrivatePhonicsRecord(record) {
  const location = 'gist:' + privatePhonicsAccount.gistId;
  return privatePhonicsStorage('readwrite', store => store.put(record, location));
}

function activatePrivatePhonics(config) {
  return queuePrivatePhonics(async () => {
    if (config && gistConfig !== config) return;
    if (privatePhonicsAccount === config && privatePhonicsRecord !== null) return;
    const changingAccount = privatePhonicsAccount?.gistId !== config?.gistId;
    privatePhonicsAccount = config;
    privatePhonicsRetryAfter = 0;
    if (changingAccount) {
      stopPronunciation();
      applyPrivatePhonicsRecord(null);
    }
    if (!config) {
      const clips = await privatePhonicsStorage('readonly', store => store.get('active'));
      applyPrivatePhonicsRecord(clips ? {clips} : null);
      return;
    }
    const cached = await privatePhonicsStorage('readonly', store => store.get('gist:' + config.gistId));
    if (cached) {
      applyPrivatePhonicsRecord(cached);
      return;
    }
    const legacy = await privatePhonicsStorage('readonly', store => store.get('active'));
    if (legacy) {
      const record = {clips: legacy, revision: crypto.randomUUID(), change: 'migrate'};
      await writePrivatePhonicsRecord(record);
      await privatePhonicsStorage('readwrite', store => store.delete('active'));
      applyPrivatePhonicsRecord(record);
    }
  });
}

async function storePrivatePhonicsChoice(clips) {
  await queuePrivatePhonics(async () => {
    let record = clips ? {clips} : null;
    if (privatePhonicsAccount) {
      record = {clips, revision: crypto.randomUUID(), change: 'replace'};
      await writePrivatePhonicsRecord(record);
    } else {
      await privatePhonicsStorage('readwrite', store =>
        clips ? store.put(clips, 'active') : store.delete('active'));
    }
    stopPronunciation();
    applyPrivatePhonicsRecord(record);
  });
  if (privatePhonicsAccount) {
    // Fetch the current pointer before writing and preserve outstanding uploads across reloads.
    refreshPrivatePhonicsNow();
  }
}

function refreshPrivatePhonicsNow() {
  const config = privatePhonicsAccount;
  if (!config || config !== gistConfig || Date.now() < Math.max(retryAfter, privatePhonicsRetryAfter)) return;
  queuePrivatePhonics(async () => {
    if (config !== privatePhonicsAccount || config !== gistConfig) return;
    try {
      const data = await githubRequest('/gists/' + config.gistId, {}, config);
      await reconcilePrivatePhonics(data.files?.[privatePhonicsPointer], config);
    } catch (error) {
      handlePrivatePhonicsSyncError(error);
    }
  });
}

function syncPrivatePhonics(pointer, config, epoch = privatePhonicsEpoch) {
  if (!config || Date.now() < privatePhonicsRetryAfter) return;
  queuePrivatePhonics(async () => {
    if (config !== privatePhonicsAccount || config !== gistConfig || epoch !== privatePhonicsEpoch) return;
    try {
      await reconcilePrivatePhonics(pointer, config);
    } catch (error) {
      handlePrivatePhonicsSyncError(error);
    }
  });
}

function handlePrivatePhonicsSyncError(error) {
  privatePhonicsRetryAfter = Date.now() + 120000;
  updatePrivatePhonicsStatus('個人音檔尚未同步，網站會稍後重試。' +
    (error?.message ? ' ' + error.message : ''));
}

function privatePhonicsChunkName(index) {
  return 'wordgarden-ipa-' + String(index).padStart(2, '0') + '.json';
}

async function encryptPrivatePhonicsChunks(record, key) {
  const clips = Object.fromEntries(await Promise.all(Object.entries(record.clips).map(async ([ipa, blob]) =>
    [ipa, bytesToBase64(new Uint8Array(await blob.arrayBuffer()))])));
  const text = JSON.stringify({format: 'wordgarden-private-ipa-v1', clips});
  if (text.length > privatePhonicsMaxBytes) throw new Error('個人音檔包超過大小限制。');
  const files = {};
  let count = 0;
  for (let start = 0; start < text.length; start += privatePhonicsChunkSize) {
    const index = count++;
    const content = await seal({
      format: 'wordgarden-private-ipa-chunk-v1',
      revision: record.revision,
      index,
      text: text.slice(start, start + privatePhonicsChunkSize)
    }, key);
    files[privatePhonicsChunkName(index)] = {content};
  }
  return {files, count};
}

async function readPrivatePhonicsPointer(file, config) {
  if (!file) return null;
  const pointer = await unseal(await gistFileText(file), config.key);
  if (pointer.format !== 'wordgarden-private-ipa-link-v1' ||
      !/^[0-9a-f-]{36}$/i.test(pointer.revision) ||
      (pointer.removed !== true && (!/^[a-f0-9]{20,40}$/i.test(pointer.audioGistId) ||
       !Number.isInteger(pointer.count) || pointer.count < 1 ||
       pointer.count > Math.ceil(privatePhonicsMaxBytes / privatePhonicsChunkSize)))) {
    throw new Error('個人音檔的同步設定不完整。');
  }
  return pointer;
}

async function pullPrivatePhonics(pointer, config) {
  if (pointer.removed) return {revision: pointer.revision, clips: null};
  const data = await githubRequest('/gists/' + pointer.audioGistId, {}, config);
  const pieces = [];
  for (let index = 0; index < pointer.count; index++) {
    const file = data.files?.[privatePhonicsChunkName(index)];
    if (!file) throw new Error('個人音檔的同步資料不完整。');
    const part = await unseal(await gistFileText(file), config.key);
    if (part.format !== 'wordgarden-private-ipa-chunk-v1' ||
        part.revision !== pointer.revision || part.index !== index ||
        typeof part.text !== 'string' || part.text.length > privatePhonicsChunkSize) {
      throw new Error('個人音檔的同步資料不相符。');
    }
    pieces.push(part.text);
  }
  const text = pieces.join('');
  if (text.length > privatePhonicsMaxBytes) throw new Error('個人音檔包超過大小限制。');
  return {revision: pointer.revision, clips: parsePrivatePhonicsPack(text)};
}

async function pushPrivatePhonics(record, config) {
  let pointer = record.staged;
  if (!pointer) {
    pointer = {format: 'wordgarden-private-ipa-link-v1', revision: record.revision};
    if (record.clips) {
      const {files, count} = await encryptPrivatePhonicsChunks(record, config.key);
      const result = await githubRequest('/gists', {
        method: 'POST',
        body: JSON.stringify({description: 'Word Garden encrypted IPA recordings', public: false, files})
      }, config);
      if (!/^[a-f0-9]{20,40}$/i.test(result.id)) throw new Error('GitHub 未回傳個人音檔的位置。');
      Object.assign(pointer, {audioGistId: result.id, count});
    } else {
      pointer.removed = true;
    }
    await writePrivatePhonicsRecord({...record, staged: pointer});
    privatePhonicsRecord = {...record, staged: pointer};
  }
  const content = await seal(pointer, config.key);
  await githubRequest('/gists/' + config.gistId, {
    method: 'PATCH', body: JSON.stringify({files: {[privatePhonicsPointer]: {content}}})
  }, config);
  privatePhonicsEpoch++;
}

async function reconcilePrivatePhonics(file, config) {
  const pointer = await readPrivatePhonicsPointer(file, config);
  const current = privatePhonicsRecord;
  let record;
  if (current?.change && pointer?.revision === current.revision) {
    record = {revision: current.revision, clips: current.clips};
  } else if (current?.change === 'replace' || (current?.change === 'migrate' && !pointer)) {
    await pushPrivatePhonics(current, config);
    record = {revision: current.revision, clips: current.clips};
  } else if (pointer && pointer.revision !== current?.revision) {
    if (!pointer.removed) updatePrivatePhonicsStatus('正在同步個人音檔…');
    record = await pullPrivatePhonics(pointer, config);
  }
  if (!record) return;
  await writePrivatePhonicsRecord(record);
  if (config !== gistConfig) return;
  stopPronunciation();
  applyPrivatePhonicsRecord(record);
}
