# Water World (three.js)

Stone pavilions with teal tiled domes standing in a clear lagoon, joined by balustraded bridges and ringed by limestone rock stacks, a waterfall, a rock arch, a sand spit, boulders and coral. The camera tours the lagoon on its own, or you can take it and look around. Everything you hear is made in code while the page loads.

## [See it live in your browser →](https://iamtechartist.github.io/water-world/)

Nothing to install. Open the link and press Enter (or Enter without sound).

[![A domed stone pavilion on a balustraded bridge in a turquoise lagoon, a waterfall pouring off a rock stack behind it and a rock arch with palms to the right. Click to see it live.](docs/preview.jpg)](https://iamtechartist.github.io/water-world/)

MIT License · by [Techartist](https://iamtechartist.com/)

## How the water is made

The sea is one flat sheet. There is no mesh for the sand under it.

1. **Waves** (`src/waves.js`): a sum of travelling sine waves on a repeating 8 m tile, each moving at the speed real water waves of that length move. The long ones lens the sun onto the sand, the short ones glitter. The boats sample the same waves in JavaScript, so they ride what the picture shows.
2. **Seeing through it** (`src/sea.js`): each pixel of the surface bends its line of sight by the ripple slope and follows it down to the sand. The depth of the sand anywhere comes from one function (`src/world.js`), drawn once into a texture. The mosaic rings, sea grass and coral are painted where that line lands, so they wobble and magnify the way things under real water do.
3. **Light on the floor**: the sand lights itself. Sunlight comes through the water and loses its reds first with depth, the moving net of focused sunlight (caustics) comes from the long waves, and a shadow sheet (the scene drawn from the sun's side) puts the shade of what stands in the water on the sand under it.
4. **The surface**: what the water mirrors goes on top, more of it at grazing angles: the sky from its own colour function, the clouds and buildings from a mirrored camera, and the sun's glitter.

## What else is in it

- **The waterfall** (`src/life.js`): two curtains of falling water built from ropes, surges and gaps, scrolled at the pace gravity would move them, 1500 drops each on its own thrown path, a boil and spray at the foot, rings on the sea, and a dark wet chute painted on the rock behind it.
- **Stone and rock** (`src/stone.js`): a colour per face times a light map baked in Blender's Cycles. Rock goes through the same shader, so it bends and catches caustics under the water line.
- **Life**: sailboats, fountain water, palms and trees that sway, gulls, and 3D clouds round the horizon (`src/clouds3d.js`, `src/sky.js`).
- **Sound with no audio files** (`src/sound-bank.js`, `src/sound.js`): the waterfall, slow laps against the stone, a fountain, palm rustle, wind chimes under the pavilions, small birds and gulls, all synthesised with Web Audio. Every sound follows the camera: the waterfall grows from a far murmur to a roar as you come close, and laps come from the nearest wall or rock.
- **The tour** (`src/main.js`): a closed path through the lagoon with stops at the pavilions, the waterfall, the arch, the boulders and the coral.

## 放置ゲーム「ラグーン・リバイバル」

このフォークでは潟湖が放置ゲームになっています（企画書: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)）。

- 施設がシェルを生み、閉じている間も収入の 35% が最大 6 時間ぶん貯まります。水面をタップしても少し集まります。
- 施設を育てると、カモメ・帆船・噴水が潟湖に戻ってきます。
- 景色の中のもの（ヤシ・カモメ・帆船・噴水・滝の虹・蝶・魚・蟹・ヤドカリ・真珠貝・ウミガメ・サギ・イルカ）をタップすると反応して、シェルや一時的なボーナスがもらえます。出会った生き物は図鑑に載ります。
- 施設を育てると島の緑が増え、草花・蓮・動物が増えていきます。「景色だけ見る」（`H` キー）でメニューを隠せます。
- 「島を共有」で島コード（または URL）を友達に送ると、友達は「友達の島へ」に貼り付けてあなたの潟湖を見に来られます。
- 訪問者は一言とスタンプを添えた「ボトルメール」のコードを作って送り返せます。受け取った側（届いた手紙に残ります）も送った側もシェルがもらえます。訪ねた島の貝は「貝のアルバム」に集まります。
- 「引き継ぎ」でセーブ全体をコードにして、別の端末やブラウザへ移せます。
- 保存はブラウザ内（localStorage）だけ。サーバーは使いません。
- 読み込み画面もゲーム用のタイトル画面になっています（進み具合に合わせて、夕暮れの廃墟が昼の潟湖に変わります）。
- `?nogame` で元のシーンだけを表示します。

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static files in dist/
```

It needs Node 20.19 or newer. It uses three.js 0.187 and Vite, and nothing else. It runs on WebGL 2, so any current browser will do.

Controls:

- Tour button or `T`: start or stop the tour. Dragging also takes the camera off the tour.
- Drag to look around, mouse wheel or pinch to move in and out. Arrow keys turn and tilt, `+` and `-` move in and out.
- Sound button or `M`: sound on and off.

Add to the address:

- `?notour` to open on the still opening view.
- `?speed=3` for a slower tour (metres a second, 5 by default).
- `?skip` to go straight in, without the loading screen, with sound off.

## Rebuilding the models

All the buildings, bridges and rocks are made from code in Blender 5.3. `src/layout.json` says where everything stands, and both the page and Blender read it.

```
blender -b --factory-startup --python art/build.py -- --bake --size 4096 --samples 256
npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
node tools/pack.mjs
```

`art/build.py` builds the scene (`art/kit.py` is the modelling kit) and `art/bake.py` bakes the light in Cycles, which takes about two minutes on an Apple M4. It writes `public/models/world_raw.glb` and `world_lm.png`; `tools/pack.mjs` compresses those into `world.glb` and `world_lm.webp`, which the page loads. It needs ffmpeg for the WebP. `--size 2048 --samples 48` gives a quick test bake.

## License

MIT, see [LICENSE](LICENSE). It covers the code, the 3D models and the sound: use them, change them and ship them, in personal or commercial work. Keep the license file with any copy you pass on.

The Techartist name and logo (the loading screen in `index.html` and the icons in `public/`) are not part of the license. Put your own in before you publish something built on this.
