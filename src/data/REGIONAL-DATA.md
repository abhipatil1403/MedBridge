Country/currency metadata in `region-currencies.json` is derived from the `world-countries` 5.1.0 database by Mohammed Le Doze and contributors: https://github.com/mledoze/countries.

This derived metadata database is available under ODbL-1.0; see `region-currencies.LICENSE`. Regenerate it with `node scripts/sync-region-data.mjs`. These records contain currency identities, not exchange rates. Live indicative rates come from the existing FX endpoint. A missing rate is shown as unavailable rather than treating it as 1:1 with USD.

Country calling codes use libphonenumber-js; timezone identities use countries-and-timezones and the runtime's IANA timezone data. Browser geolocation is converted to a country locally by the server using @rapideditor/country-coder; precise coordinates are not stored or sent to a third-party geocoding service.
