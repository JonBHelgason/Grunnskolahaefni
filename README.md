# Grunnskólahæfni — Ævintýraeyjan

Íslenskur lærdómsleikur (PWA) fyrir 6 ára barn á iPad, hannaður til að virka **100% án nettengingar** (offline) þegar honum er bætt á heimaskjáinn.

## Smáleikir (9 alls á 4 svæðum)

- **Risaeðluskógur:** Stafa- & hljóðaveiði, Orðasmiðurinn, Stafaskrift (fingur / Apple Pencil)
- **Kubbaborg:** 10-vinir & Kubbareikningur
- **Geimstöð:** Rím-lestin & atkvæði, Róbot-forritun, Samsett orð (Töfrapottur)
- **Dýragarður & Bær:** Samstæðuspil, Klukkan, dagar & íslenskir peningar

## Keyrsla heima á Wi-Fi (til að prófa strax á iPad)

1. Keyrðu í verkefnamöppunni:
   ```bash
   npm install
   npm run build
   npm run preview -- --host
   ```
   *(Eða `npm run dev -- --host` fyrir þróunarham — ATH. Service Worker offline-vistun virkar best með `npm run build` + `npm run preview -- --host`.)*
2. Opnaðu Safari á iPad-inum á sömu nettengingu og sláðu inn IP-töluna sem birtist í terminalinum (t.d. `http://192.168.1.XX:4173`).

## Varanleg útgáfa á GitHub Pages (mælt með fyrir iPad offline)

1. Ýttu verkefninu í GitHub-geymslu með aðalgrein `main`.
2. Opnaðu **Settings → Pages** í GitHub-geymslunni og veldu **Source: GitHub Actions**.
3. Workflow-ið í `.github/workflows/deploy-pages.yml` byggir verkefnið sjálfkrafa og birtir vefappið á `https://<notandanafn>.github.io/<geymsluheiti>/`.
   *(Einnig er hægt að draga `dist/` möppuna beint inn í Cloudflare Pages.)*

## Bæta á heimaskjá á iPad (100% offline PWA)

1. Opnaðu vefslóðina í **Safari** á iPad (ekki Chrome/in-app vafra).
2. Ýttu á **Deila**-takkann (kassi með ör upp) efst í hægra horninu.
3. Veldu **Bæta við heimaskjá** (*Add to Home Screen*) og staðfestu.
4. Opnaðu leikinn af heimaskjánum einu sinni á meðan iPad-inn er tengdur við netið svo Service Worker-inn vistist að fullu í skyndiminni — eftir það virkar leikurinn, allar myndir og allt íslenskt tal án nettengingar!
