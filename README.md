# Glass Home

A glass-style home screen for Samsung TVs, built as a [TizenBrew](https://github.com/reisxd/TizenBrew) app module. Made for a 2019 QLED (Tizen 5.0).

- Clock, prayer times with an alert and azan, detailed weather, headlines by topic, markets and Bitcoin
- Tiles that open your streaming apps, an IPTV player, and six original arcade games for the remote or a controller
- Free channels: names and links are read live from [iptv-org](https://github.com/iptv-org/iptv), a public community list. This project does not run, check or store any stream
- Photos that change every five minutes and follow the season, with snow, rain, leaves or sunlight drawn over them

## Install

1. In TizenBrew, press the green button to open the module manager.
2. Choose **Add GitHub Module** and enter this repository as `owner/name`.
3. Go back and open **Glass Home**. Set your city the first time.

Your city, prayer settings and IPTV details are typed on the TV and stay in the TV's own storage. Nothing personal is in this repository.

## Good to know

- Stock index levels are a saved snapshot and show their date. Bitcoin, weather and headlines update by themselves.
- The doorbell view is a placeholder.
- `service.js` is a small helper that runs beside the page on the TV and answers only the page.

See [NOTICES.md](NOTICES.md) for photo, font, icon and sound credits.
