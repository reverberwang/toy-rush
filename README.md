# Toy Rush

[Play on OpenGame](https://opengame.io/g/8rw4ub9jmi) · [中文说明](README.zh-CN.md) · [Music credits](media/music/Credits.md) · [Licensing](NOTICE.md)

Race through a bedroom, a candy kitchen and a space station in a toy car. Jump over swinging hammers, smash block walls and fire missiles behind you without turning the car around. Each race lasts three laps.

Created by [@reverberwang](https://github.com/reverberwang) for OpenGame Game Jam #1, Racing & Sports.

![A race through the bedroom in Toy Rush](docs/RaceEnglish.png)

| English competition build | Chinese desktop and LAN build |
| --- | --- |
| One driver and three AI opponents | Solo or one to four players on the same local network |
| Open `dist/index.html` | Open `ToyRush.html` or run `StartLAN.cmd` |
| [Play online](https://opengame.io/g/8rw4ub9jmi) | AI fills empty seats and takes over disconnected cars |

## Build from source

Use Python 3.9 or newer and a desktop browser with WebGL. Both builds use the Python standard library and the assets in this repository. No Blender installation is needed to play.

```sh
git clone https://github.com/reverberwang/toy-rush.git
cd toy-rush
python build.py
```

Use `python3` if that is the name of your interpreter. Open the HTML file for your preferred edition. Both files are self-contained and playable offline. Rebuild after changing the source.

## Race with friends

1. Build the game. On the host, install Node.js 22 or newer and run `node server/server.js` from the repository root. Windows users can instead double-click `StartLAN.cmd`.
2. On the host, open [the local lobby](http://127.0.0.1:8790/#lan). Choose a 4–8 digit room number. The first driver becomes the room owner.
3. Share the LAN address displayed in the lobby and the room number with friends on the same subnet. Only the host runs the server. Each player chooses a different car.
4. The owner selects a track and difficulty and starts the race. New drivers can join between races. Stop the terminal server with Ctrl+C or use `StopLAN.cmd` for the Windows launcher.

Use a trusted LAN. The room number groups players and anyone on the subnet with that number can join. The server uses TCP port 8790. Keep it off the public internet.

## Controls

| Input | Action |
| --- | --- |
| W / S | Accelerate / brake |
| A / D | Steer |
| Hold Space | Look and shoot backward. Release to face forward. |
| Q / E | Activate your car’s skill / use a pickup or toggle nitro |
| Mouse / left click / hold right click | Aim / fire / zoom |
| V / M | Change chase camera distance / mute audio |
| Esc | Pause solo play or open the exit menu during a LAN race |

![Choose one of six cars in the garage](docs/GarageEN.png)

| Sugar Run | Orbit 9 |
| --- | --- |
| ![Sugar Run](docs/Track2EN.png) | ![Orbit 9](docs/Track3EN.png) |

## Source map

- `src/` contains the Chinese game, LAN client and shared LAN physics. `english/src/` contains the English competition edition. The editions keep separate gameplay files to reproduce their original builds.
- `server/` runs the authoritative race simulation with WebSockets. The ws library is vendored in `server/ws/`.
- `Models/` contains six editable Blender projects, FBX exports and Python tools. `media/coupe.js` holds the browser meshes used by both builds.
- `media/music/` contains five tracks by [Patrick de Arteaga](https://patrickdearteaga.com/), with [credits and license information](media/music/Credits.md).
- `vendor/` contains Three.js and its license.

To export a changed model in Blender 5.2, run `blender -b --python Models/export.py -- POGO`, substituting the car's file stem. Then run `blender -b --python src/pack.py` and `python build.py`. Back up manual edits first. The procedural generator `Models/toys.py` overwrites the selected Blender projects, or all six when no cars are specified. Check regenerated files for local paths before sharing.

## License

The original source code is available under the [MIT License](LICENSE). **Vehicle models and their mesh data are reserved separately.** The music and third-party libraries retain their own licenses. See [NOTICE.md](NOTICE.md) before redistributing a build or reusing assets.
