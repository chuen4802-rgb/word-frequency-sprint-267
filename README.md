# word-frequency-sprint-267

![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg?utm_source=github&utm_medium=readme)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/chuen4802-rgb/word-frequency-sprint-267/rank.svg?utm_source=github&utm_medium=readme)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/chuen4802-rgb/word-frequency-sprint-267/reward.svg?utm_source=github&utm_medium=readme)

Entry for [Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) on make.fun.

## Approach

One pass over the raw input Buffer: words are hashed byte by byte while
scanning and counted in a custom open-addressing hash table backed by typed
arrays (start offset, length, count, hash per slot), so no string is
allocated per occurrence. The table doubles if the distinct-word load passes
70%. Top-10 selection scans distinct words only, keeping a running
worst-of-ten threshold (count descending, word ascending on ties); only the
output words are ever decoded to strings.

## Run

```bash
node main.ts
```

Reads `/input/<id>.in`, writes the ten most frequent words to
`/output/<id>.out`, one `<word> <count>` per line. Node.js 22 standard
library only.
