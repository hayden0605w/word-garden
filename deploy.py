from pathlib import Path
import argparse,csv,hashlib,io,json,re,zipfile,shutil
from expansion_art import make_illustrations
parser = argparse.ArgumentParser(description='Assemble the static Word Garden site.')
parser.add_argument('--illustration-font', type=Path, default=Path('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'))
args = parser.parse_args()
root=Path(__file__).parent
out=root/'_site'
out.mkdir(exist_ok=True)
for name in ['index.html','sources.html','social-preview.png']:shutil.copy2(root/name,out/name)
(out/'assets').mkdir(exist_ok=True)
for image in ('garden-meadow.webp','fen-fen.webp','fen-fen-poses.webp','fen-fen-flight.webp',
              'lan-lan.webp','lan-lan-poses.webp','lan-lan-flight.webp'):
    shutil.copy2(root/'source/images'/image, out/'assets'/image)
shutil.copytree(root/'source/images/garden', out/'assets/garden', dirs_exist_ok=True)
example_audio_dir = out/'assets/example-audio'
example_audio_dir.mkdir(exist_ok=True)
example_pack = root/'example-audio-parts'
example_clips = json.loads((example_pack/'catalog.json').read_text())
expected_example_files = {clip['file'] for clip in example_clips.values()}
packaged_example_files = set()
for entry in json.loads((example_pack/'parts.json').read_text()):
    if not re.fullmatch(r'\d{3}\.part', entry['file']):
        raise ValueError('Invalid example audio archive part name')
    part = (example_pack/entry['file']).read_bytes()
    if len(part) != entry['size'] or hashlib.sha256(part).hexdigest() != entry['sha256']:
        raise ValueError('Example audio checksum failed: '+entry['file'])
    with zipfile.ZipFile(io.BytesIO(part)) as archive:
        names = archive.namelist()
        files = set(names)
        if len(names) != len(files) or files & packaged_example_files or not files <= expected_example_files or any(
                not re.fullmatch(r'\d{4}\.mp3', file) for file in files):
            raise ValueError('Example audio archive does not match the catalog: '+entry['file'])
        archive.extractall(example_audio_dir)
        packaged_example_files.update(files)
if packaged_example_files != expected_example_files:
    raise ValueError('Example audio archive is incomplete')
manifest=root/'assets-parts/manifest.json'
if manifest.exists():
    chunks=[]
    for entry in json.loads(manifest.read_text()):
        blob=(root/entry['path']).read_bytes()
        if len(blob)!=entry['size'] or hashlib.sha256(blob).hexdigest()!=entry['sha256']:raise ValueError('Asset checksum failed: '+entry['path'])
        chunks.append(blob)
    archive=io.BytesIO(b''.join(chunks))
else:archive=root/'assets.zip'
with zipfile.ZipFile(archive) as z:
    for entry in z.infolist():
        target=(out/entry.filename).resolve()
        if not target.is_relative_to(out.resolve()):raise ValueError('Unsafe archive path')
    z.extractall(out)
# Verified dictionary recordings are stored in checksum-protected archive parts.
dictionary_parts=root/'audio-overrides/parts.json'
if dictionary_parts.exists():
    chunks=[]
    for entry in json.loads(dictionary_parts.read_text()):
        part=(root/entry['path']).read_bytes()
        if len(part)!=entry['size'] or hashlib.sha256(part).hexdigest()!=entry['sha256']:
            raise ValueError('Dictionary audio checksum failed: '+entry['path'])
        chunks.append(part)
    with zipfile.ZipFile(io.BytesIO(b''.join(chunks))) as z:
        for entry in z.infolist():
            target=(out/entry.filename).resolve()
            if not target.is_relative_to((out/'assets/audio').resolve()):raise ValueError('Unsafe audio archive path')
        z.extractall(out)

# Package the short IPA reference recordings for local playback.
phoneme_manifest = root / 'audio-phonemes/manifest.json'
if phoneme_manifest.exists():
    chunks = []
    for entry in json.loads(phoneme_manifest.read_text()):
        part = (root / entry['path']).read_bytes()
        if len(part) != entry['size'] or hashlib.sha256(part).hexdigest() != entry['sha256']:
            raise ValueError('Phoneme audio checksum failed: ' + entry['path'])
        chunks.append(part)
    with zipfile.ZipFile(io.BytesIO(b''.join(chunks))) as archive:
        for entry in archive.infolist():
            target = (out / entry.filename).resolve()
            if not target.is_relative_to((out / 'assets/phonemes').resolve()):
                raise ValueError('Unsafe phoneme archive path')
        archive.extractall(out)

# The connected /ən/ sample is the weak ending clipped from the bundled mountain recording.
shutil.copy2(root / 'audio-phonemes/schwa-n.mp3', out / 'assets/phonemes/schwa-n.mp3')

# Small reviewed pronunciation replacements overlay the original bundled archive.
overrides=root/'audio-overrides/manifest.json'
if overrides.exists():
    pronunciation_path=out/'assets/pronunciations.json'
    pronunciations=json.loads(pronunciation_path.read_text())
    for word,entry in json.loads(overrides.read_text()).items():
        entry=dict(entry)
        filename=entry.pop('file')
        if entry.pop('bundledFile', False):
            shutil.copy2(root/'audio-overrides'/filename, out/entry['url'])
        if entry.get('sha256'):
            target=out/entry['url']
            if not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest()!=entry['sha256']:
                raise ValueError('Bundled dictionary recording invalid: '+word)
        else:shutil.copy2(root/'audio-overrides'/filename,out/entry['url'])
        pronunciations[word]=entry
    pronunciation_path.write_text(json.dumps(pronunciations,ensure_ascii=False,separators=(',',':')))
# The reviewed learning meanings also ship in the static catalog itself.
review_path=root/'source/card-review.json'
if review_path.exists():
    review=json.loads(review_path.read_text())
    catalog_path=out/'assets/catalog.json'
    catalog=json.loads(catalog_path.read_text())
    if len(review)!=len(catalog['words']):raise ValueError('Incomplete card review')
    for word in catalog['words']:
        entry=review[word['word']]
        word['zh']=entry['zh']
        if entry['symbol']=='@spatial':word['category']='方位與位置'
        if word['word']=='I':word['aliases']=[alias for alias in word['aliases'] if alias!='my']
    catalog['reviewedCount']=len(review)
    make_illustrations(root/'source/catalog-base-art.txt', out/'assets/base-art',
                       args.illustration_font, list(review))

    expansion = root / 'source/catalog-expansion.tsv'
    pronunciations = json.loads((out/'assets/pronunciations.json').read_text(encoding='utf-8'))
    groups = {'common': '常用詞擴充', 'reading': '閱讀詞擴充'}
    known = {card['word'].casefold() for card in catalog['words']}
    expansion_words = []
    with expansion.open(encoding='utf-8', newline='') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            word, meaning = row['word'], row['zh']
            key = word.casefold()
            if key in known or not re.fullmatch(r"[A-Za-z][A-Za-z .'-]{0,59}", word):
                raise ValueError('Invalid or duplicate expansion headword: ' + word)
            if not meaning.strip() or len(meaning)>100 or row['group'] not in groups:
                raise ValueError('Invalid expansion metadata: ' + word)
            known.add(key)
            expansion_words.append(word)
            audio = pronunciations.get(key)
            catalog['words'].append({
                'id': 'common-' + hashlib.sha256(key.encode()).hexdigest()[:20],
                'word': word,
                'zh': meaning,
                'category': groups[row['group']],
                'emoji': '📘',
                'aliases': [row['alias']] if row['alias'] else [],
                'expanded': True,
                'audioReady': bool(audio),
                'audioMode': 'composite' if audio and audio.get('composite') else 'recording' if audio else 'speech',
                'audioNote': audio.get('note', '') if audio else '',
            })
    catalog['words'].sort(key=lambda card: card['word'].casefold())
    catalog['expandedCount'] = len(catalog['words']) - catalog['reviewedCount']
    catalog['readyCount'] = sum(card['audioReady'] for card in catalog['words'])
    make_illustrations(root/'source/catalog-expansion-art.txt', out/'assets/expansion-art',
                       args.illustration_font, expansion_words, lowercase=True)
    shutil.copy2(root/'source/catalog-expansion-LICENSE.txt', out/'assets/catalog-expansion-LICENSE.txt')
    shutil.copy2(root/'source/cmudict-LICENSE.txt', out/'assets/cmudict-LICENSE.txt')
    shutil.copy2(root/'source/NotoColorEmoji-LICENSE.txt', out/'assets/NotoColorEmoji-LICENSE.txt')
    sources = out/'sources.html'
    page = sources.read_text(encoding='utf-8')
    sources.write_text(page.replace('</body>', '<section><h2>擴充常用字庫</h2>'
        '<p><a href="assets/catalog-expansion-LICENSE.txt">詞彙與中文釋義的來源及授權</a></p>'
        '<p>拼讀提示參考 <a href="https://github.com/cmusphinx/cmudict">CMUdict 美式讀音詞典</a>。'
        '<a href="assets/cmudict-LICENSE.txt">CMUdict 授權</a></p>'
        '<p>字卡插圖由單字小花園組圖，部分圖形來自 <a href="https://github.com/googlefonts/noto-emoji">Noto Emoji</a>。'
        '<a href="assets/NotoColorEmoji-LICENSE.txt">Noto Emoji 授權</a></p>'
        '</section></body>', 1), encoding='utf-8')
    catalog_path.write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')))
shutil.copytree(root/'vendor',out/'vendor',dirs_exist_ok=True)
(out/'.nojekyll').touch()
print('GitHub Pages build complete')
