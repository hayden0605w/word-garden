"""Build the expansion's grapheme-to-sound hints using a local CMUdict file.

Run from the checkout with python tools/build-expansion-phonics.py /path/to/cmudict.dict.
Only the selected words and their alignments ship with the site.
"""

import argparse
from collections import Counter, defaultdict
import csv
from functools import cache
import json
from math import log
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]
VOWEL_GRAPHEMES = 'a e i o u y ae ai au aw ay ea ee ei eo eu ew ey ia ie io oa oe oi oo ou ow oy ue ui uy'.split()
VOWEL_SOUNDS = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
WEAK_VOWELS = {'AH0', 'ER0', 'IY0', 'UW0'}

# Common patterns supplement the examples in the reviewed base catalog.
# Unstressed AH remains distinct from stressed AH throughout alignment.
PATTERNS = {
    'bb': ['B'], 'cc': ['K', 'K S'], 'dd': ['D'], 'ff': ['F'], 'gg': ['G', 'JH'],
    'jj': ['JH'], 'kk': ['K'], 'll': ['L'], 'mm': ['M'], 'nn': ['N'],
    'pp': ['P'], 'rr': ['R'], 'ss': ['S', 'Z', 'SH'], 'tt': ['T'], 'zz': ['Z'],
    'dg': ['JH'], 'dge': ['JH'], 'dj': ['JH'], 'tch': ['CH'], 'ph': ['F'], 'sh': ['SH'], 'sch': ['SH', 'S K'],
    'ch': ['CH', 'K', 'SH'], 'th': ['TH', 'DH', 'T'], 'wh': ['W', 'HH'],
    'kh': ['K'], 'gh': ['G', 'F'], 'qu': ['K W', 'K'], 'gu': ['G', 'G W'],
    'wr': ['R'], 'rh': ['R'], 'kn': ['N'], 'gn': ['N', 'G N'], 'pn': ['N'],
    'ps': ['S'], 'pt': ['T'], 'mn': ['M', 'M N'], 'mb': ['M', 'M B'],
    'ng': ['NG', 'NG G', 'NG K'], 'n': ['N', 'NG'], 'ngue': ['NG'], 'ct': ['K T', 'K CH'],
    'x': ['K S', 'G Z', 'Z', 'K SH', 'G ZH'], 'xc': ['K S'], 's': ['S', 'Z', 'SH', 'ZH'],
    'c': ['K', 'S', 'SH'], 'g': ['G', 'JH', 'ZH'], 'j': ['JH', 'HH'],
    'sc': ['S', 'S K'], 'sci': ['SH'], 'ti': ['SH', 'CH', 'SH IY'],
    'ci': ['SH', 'S', 'CH'], 'si': ['SH', 'ZH'],
    'ssi': ['SH', 'ZH'], 'xi': ['K SH'], 'tu': ['CH UW', 'CH AH0', 'CH ER0'],
    'ssu': ['SH UW', 'SH AH0', 'SH ER0'], 'su': ['ZH', 'ZH UW', 'SH UW', 'SH ER0'],
    'ed': ['D', 'T', 'IH D', 'AH0 D', 'EH D'], 'es': ['S', 'Z', 'IH Z', 'AH0 Z'],
    'tion': ['SH AH0 N', 'CH AH0 N', 'ZH AH0 N'], 'sion': ['SH AH0 N', 'ZH AH0 N'],
    'cian': ['SH AH0 N'], 'ian': ['IY AH0 N', 'Y AH0 N'], 'ture': ['CH ER0', 'CH ER'],
    'sure': ['ZH ER0', 'SH ER0'], 'ssure': ['SH ER0'], 'ous': ['AH0 S'], 'eous': ['AH0 S', 'IY AH0 S'],
    'ious': ['IY AH0 S', 'Y AH0 S', 'AH0 S'], 'eau': ['OW', 'UW'],
    'ar': ['AA R', 'ER0', 'EH R'], 'er': ['ER', 'ER0', 'EH R', 'IH R'],
    'ir': ['ER', 'ER0', 'IH R'], 'or': ['AO R', 'ER', 'ER0'],
    'ear': ['IH R', 'ER', 'EH R', 'AA R', 'ER0'], 'are': ['EH R', 'AA R'],
    'ire': ['AY R', 'AY ER0'], 'ere': ['IH R', 'EH R', 'ER0'], 'ore': ['AO R'],
    'our': ['AW R', 'AW ER0', 'AO R', 'UH R', 'ER', 'ER0'], 'ure': ['Y UH R', 'UH R', 'Y ER0', 'ER0'],
    'ue': ['Y UW', 'Y AH0', 'UW AH0'], 'u': ['Y UH', 'Y UW', 'Y AH0', 'AH0 W'],
    'ua': ['Y UW', 'Y AH0', 'AH0 W AH0'], 'uae': ['UW EY'], 'uar': ['Y ER0', 'Y ER'],
    'uu': ['Y UW'], 'oar': ['AO R', 'ER0'],
    'ur': ['ER', 'ER0', 'UH R', 'Y ER0', 'Y UH R'], 'urr': ['ER', 'ER0'],
    'err': ['ER', 'ER0'], 'eur': ['ER', 'ER0'], 'oir': ['W AA R'], 'oire': ['W AA R'],
    'air': ['EH R'], 'eir': ['EH R', 'IH R'], 'war': ['W AO R'], 'wor': ['W ER'],
    'ough': ['OW', 'UW', 'AW', 'AO', 'AO F', 'AH F', 'AO T'],
    'augh': ['AO', 'AE F', 'AO F', 'AE', 'AA F'], 'igh': ['AY'],
    'le': ['AH0 L', 'L'], 're': ['ER0', 'R'], 'les': ['AH0 L Z', 'L Z'],
    'en': ['AH0 N'], 'on': ['AH0 N'], 'an': ['AH0 N'], 'in': ['AH0 N'],
    'ent': ['AH0 N T'], 'ain': ['AH0 N'], 'iu': ['Y AH0', 'IY AH0'],
    'io': ['Y AH0', 'IY AH0'], 'qua': ['K W AA'], 'cqu': ['K W'],
    'du': ['JH UW', 'JH AH0', 'JH ER0'], 'd': ['D', 'JH'], 't': ['T', 'CH'], 'm': ['M', 'AH0 M'],
    'oi': ['W AA'], 'ial': ['IY AH0 L', 'Y AH0 L'], 'ism': ['IH Z AH0 M'],
}

# American pronunciations absent from the dictionary, or selected to match the
# catalog sense where the dictionary's first homograph has another meaning.
PRONUNCIATIONS = {
    'actual': 'AE1 K CH UW0 AH0 L',
    'ancient': 'EY1 N SH AH0 N T',
    'casual': 'K AE1 ZH UW0 AH0 L',
    'casualty': 'K AE1 ZH UW0 AH0 L T IY0',
    'eventually': 'IH0 V EH1 N CH UW0 AH0 L IY0',
    'genuine': 'JH EH1 N Y UW0 IH0 N',
    'genuinely': 'JH EH1 N Y UW0 IH0 N L IY0',
    'graduate': 'G R AE1 JH UW0 AH0 T',  # noun: 畢業生
    'handwrite': 'HH AE1 N D R AY2 T',  # hand + write
    'length': 'L EH1 NG TH',
    'privilege': 'P R IH1 V AH0 L IH0 JH',
    'quadrillion': 'K W AA0 D R IH1 L Y AH0 N',
    'schedule': 'S K EH1 JH UW0 L',
    'strength': 'S T R EH1 NG TH',
    'usual': 'Y UW1 ZH UW0 AH0 L',
    'visual': 'V IH1 ZH UW0 AH0 L',
    'bass': 'B EY1 S',  # music: 低音
    'content': 'K AA1 N T EH0 N T',  # noun: 內容
    'desert': 'D EH1 Z ER0 T',  # noun: 沙漠
    'permit': 'P ER1 M IH2 T',  # noun: 許可證
    'polish': 'P AA1 L IH0 SH',  # lowercase: 擦亮
    'produce': 'P R OW1 D UW0 S',  # noun: 農產品
    'record': 'R EH1 K ER0 D',  # noun: 記錄
    'wound': 'W UW1 N D',  # noun: 傷口
}

# A small number of spellings have correspondences that are too unusual to
# extrapolate to unrelated words. The segments still use the dictionary sounds.
ALIGNMENTS = {
    'acquire': [('a', 'AH0'), ('cqu', 'K W'), ('i', 'AY1'), ('re', 'ER0')],
    'entrepreneur': [('e', 'AA2'), ('n', 'N'), ('t', 'T'), ('r', 'R'), ('e', 'AH0'),
                     ('p', 'P'), ('r', 'R'), ('e', 'AH0'), ('n', 'N'), ('eur', 'ER1')],
    'iron': [('i', 'AY1'), ('ro', 'ER0'), ('n', 'N')],
    'quadrillion': [('qu', 'K W'), ('a', 'AA0'), ('d', 'D'), ('r', 'R'), ('i', 'IH1'),
                    ('ll', 'L'), ('io', 'Y AH0'), ('n', 'N')],
    'repertoire': [('r', 'R'), ('e', 'EH1'), ('p', 'P'), ('er', 'ER0'), ('t', 'T'), ('oire', 'W AA2 R')],
}


def normalized(phone):
    if phone in ('AH0', 'ER0'):
        return phone
    return phone.rstrip('012')


def sound_key(phone):
    return phone if phone in WEAK_VOWELS else phone.rstrip('012')


def sound_examples(base):
    examples = defaultdict(Counter)
    for segments, *_ in base.values():
        for _, ipa, cue, phones in segments:
            if len(phones.split()) == 1:
                examples[sound_key(phones)][(ipa, cue)] += 1
    return {sound: counts.most_common(1)[0][0] for sound, counts in sorted(examples.items())}


def pattern_costs(base):
    examples = defaultdict(Counter)
    for segments, *_ in base.values():
        for letters, _, _, phones in segments:
            if re.fullmatch('[a-z]+', letters.lower()) and phones:
                sound = tuple(map(normalized, phones.split()))
                examples[letters.lower()][sound] += 1

    costs = defaultdict(dict)
    for letters, sounds in examples.items():
        for sound, count in sounds.items():
            costs[letters][sound] = max(0.45, 1.6 - 0.35 * log(count))
    for letters in VOWEL_GRAPHEMES:
        for sound in VOWEL_SOUNDS + ['AH0', 'ER0']:
            costs[letters].setdefault((sound,), 3.2 + 0.7 * (len(letters) > 1))
    for letters, sounds in PATTERNS.items():
        for sound in sounds:
            costs[letters].setdefault(tuple(sound.split()), 1.8)
    for letters in ("'", '-', '.', 'gh'):
        costs[letters][()] = 0.8
    for letters in ('a', 'b', 'd', 'e', 'g', 'h', 'i', 'l', 'n', 'o', 'p', 's', 't', 'u', 'w'):
        costs[letters][()] = 4.2
    return costs


def align(word, sounds, costs):
    if word in ALIGNMENTS:
        result = [(letters, value.split()) for letters, value in ALIGNMENTS[word]]
        assert ''.join(letters for letters, _ in result) == word
        assert [phone for _, phones in result for phone in phones] == sounds
        return result
    normalized_sounds = tuple(map(normalized, sounds))

    @cache
    def best(letter, phone):
        if letter == len(word):
            return (0, ()) if phone == len(sounds) else (float('inf'), ())
        winner = (float('inf'), ())
        for end in range(letter + 1, min(len(word), letter + 5) + 1):
            spelling = word[letter:end]
            for sound, cost in costs.get(spelling, {}).items():
                stop = phone + len(sound)
                if normalized_sounds[phone:stop] != sound:
                    continue
                if not sound and spelling == 'e' and end == len(word):
                    cost = 0.6
                elif spell_is_rhotic(spelling, sound):
                    cost -= 0.35
                tail_cost, tail = best(end, stop)
                if cost + tail_cost < winner[0]:
                    winner = cost + tail_cost, ((spelling, sounds[phone:stop]),) + tail
        return winner

    return best(0, 0)[1]


def spell_is_rhotic(spelling, sound):
    return len(spelling) > 1 and 'r' in spelling[1:] and len(sound) == 2 and sound[1] == 'R'


def read_dictionary(path):
    dictionary = defaultdict(list)
    for line in path.read_text(encoding='utf-8').splitlines():
        fields = line.split('#', 1)[0].split()
        if len(fields) > 1:
            word, *sounds = fields
            dictionary[re.sub(r'\(\d+\)$', '', word.lower())].append(sounds)
    return dictionary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dictionary', type=Path)
    args = parser.parse_args()
    dictionary = read_dictionary(args.dictionary)
    base = json.loads((ROOT / 'source/phonics-data.json').read_text(encoding='utf-8'))['entries']
    costs = pattern_costs(base)
    entries = {}
    unmatched = []
    with (ROOT / 'source/catalog-expansion.tsv').open(encoding='utf-8', newline='') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            word = row['word'].lower()
            if word in base:
                continue
            variants = dictionary[word]
            if word in PRONUNCIATIONS:
                sounds = PRONUNCIATIONS[word].split()
            elif variants:
                sounds = variants[0]
            else:
                unmatched.append(word)
                continue
            entry = align(word, sounds, costs)
            if not entry:
                unmatched.append(word)
                continue
            entries[word] = [' '.join(sounds), [[letters, len(phones)] for letters, phones in entry],
                             any(variant != sounds for variant in variants)]
    if unmatched:
        parser.error('No grapheme alignment for: ' + ', '.join(unmatched))
    sounds = sound_examples(base)
    missing = {sound_key(phone) for phones, *_ in entries.values() for phone in phones.split()} - sounds.keys()
    if missing:
        parser.error('No IPA or pronunciation cue for: ' + ', '.join(sorted(missing)))
    (ROOT / 'source/phonics-expansion.json').write_text(
        json.dumps({'sounds': sounds, 'entries': entries}, ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf-8')
    print(f'Wrote {len(entries)} expansion hints')


if __name__ == '__main__':
    main()
