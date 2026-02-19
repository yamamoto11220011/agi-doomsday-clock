# AGI Doomsday Clock

`2028-03-01 00:00:00 JST` をターゲットに固定した新規カウントダウンサイトです。

## Run

```bash
cd /Users/yamamotonaoya/Documents/agi-doomsday-clock
python3 -m http.server 4173
```

ブラウザで `http://localhost:4173` を開いて確認できます。

## Target switch

`/Users/yamamotonaoya/Documents/agi-doomsday-clock/js/main.js` の `TARGET_ISO` を変更してください。

- A: `2028-03-01T00:00:00+09:00`
- B: `2028-03-31T23:59:59.999+09:00`
