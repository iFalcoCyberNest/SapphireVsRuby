# Sapphire Vs Ruby

**Sapphire Vs Ruby is an AI-assisted game using GPT 6.3 Astra.**

In this first-person hero shooter, every hero can mount a weapon on cover, climb over a barrier, or hang from a window ledge. Shimmy along the sill, peek into the room, then climb in or drop away.

![The Sapphire Soldiers’ starting position on Meridian, with signs for site A, mid, and site B](Meridian.jpg)

## Play offline

1. Open [Overhang.html](Overhang.html) on GitHub and select **Download raw file**. Overhang is the in-game title.
2. Open the downloaded file in a desktop browser with WebGL 2 enabled. The game, models, and fonts are bundled in that file.
3. Choose a hero with **1–3**, switch sides with **T**, then click **Play**. Use a mouse and keyboard.

The default match is **5v5 Plant & Defuse** on [Meridian](Map.png). You play with four AI teammates against five AI opponents. Each player has one life per round. The first team to win five rounds wins the match.

Each round opens with a 15-second buy phase. Start with $8,500 for now, purchase a rifle, SMG, pistol, sniper rifle, or team-colored utility. Winning awards $3,500 and losing awards $1,900. Smoke blocks sight, flash briefly blinds the screen, and fire damages players inside its area.

## Play the objective

- **Ruby Raiders** have two minutes to plant at A or B. Stand inside the site and hold **G** to open the red phone-like armer. It automatically enters a random four-digit arm code for five seconds, shows **ARMING…**, then shows **ARMED** and places the device on the floor. If the carrier falls, another Raider can recover the dropped phone by walking over it.
- **Sapphire Soldiers** defend both sites. After a plant, locate the phone and hold **G**. The blue defuser automatically enters the displayed arm code in reverse for five seconds, shows **DEFUSING…**, then shows **DEFUSED**. Releasing **G** cancels an active sequence. The fuse runs for 40 seconds, even if every Raider is down.

## Controls

| Action | Input |
| --- | --- |
| Pick Vex, Rook, or Echo before a match | 1, 2, or 3 |
| Switch team or map before a match | T or M |
| Move, sprint, crouch, go prone | WASD, Shift, C, Z |
| Slide | C while sprinting |
| Mount or unmount a weapon | F |
| Jump, vault, or climb | Space |
| Hang from a window or drop | E |
| Peek or shimmy while hanging | W or A/D |
| Fire, aim, reload | Left mouse, right mouse, R |
| Select rifle, SMG, pistol, or sniper rifle | 1–4 or mouse wheel |
| Activate Overdrive, Armor, or Heal | Q |
| Open the buy menu during buy phase | B |
| Buy a weapon or utility | Click a buy card |
| Deploy smoke, flash, or fire grenade | 5, 6, or 7 |
| Arm or defuse the phone | Hold G near the objective |
| View Meridian map, controls, or armory | Tab, H, V |
| Pause | Esc |

## Run from source

Use Node.js 20 or newer and npm. From the project directory, run

```sh
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). The source entry point is `index.html`. Gameplay and bots live in `game.js`, the Meridian map in `meridian.js`, the soldier models in `soldiers.js`, and the weapons in `arsenal.js`.

View the [soldier lineup](Soldiers.jpg) and the [Sapphire](Armory.png) and [Ruby](RubyArmory.png) weapons. To refresh these previews after building, run `node lineup.cjs`, `node weapons.cjs`, and `node weapons.cjs --ruby`.

Run `npm run build` to regenerate the standalone `Overhang.html`. On Linux with Chromium at `/usr/bin/chromium`, run `npm run test:rounds` to check round rules, bot navigation, and match completion on Meridian and Solara. Run `node traversal.cjs` to check routes, stairs, and window traversal.

## Third-party assets

The game uses Three.js (MIT), Barlow Condensed and Space Grotesk (SIL Open Font License 1.1). The standalone file includes their license notices.

## Backup and references

- [Original project ZIP](backup/Sapphire-Vs-Ruby.zip) and [original game README](backup/README.md)
- [Game screenshots and design references](reference/README.md)
- [Meridian map](Map.png) and [Plant & Defuse gameplay](reference/screenshots/playing.jpg)
