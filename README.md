# ⚔️ Władcy Krain

Turowa strategia fantasy w przeglądarce, w duchu klasycznych *Heroes of Might and Magic 3*.
Działa na komputerze i telefonie – bez instalacji, bez serwera, bez kont.

**PM MIKER STUDIO** · *Pomysły zmieniam w kod*

## 🎮 Graj

Po włączeniu GitHub Pages gra jest dostępna pod adresem:
`https://<twoj-login>.github.io/wladcy-krain/`

Możesz też po prostu otworzyć plik `index.html` w przeglądarce.

## 📜 O grze

- **Mapa przygody** losowana przy każdej nowej grze (łąki, lasy, bagna, góry, woda, drogi) z mgłą wojny i mini-mapą.
- **Bohater** zdobywa doświadczenie, awansuje (wybór cechy: Atak, Obrona, Moc, Wiedza), zbiera artefakty i uczy się czarów.
- **Zamek Złotogród** – jedna budowla dziennie: Ratusz (dochód), Gildia Magów (czary), Targowisko, 6 siedzib jednostek: Pikinierzy, Łucznicy, Gryfy, Mnisi, Rycerze, Anioły. Nowi rekruci co tydzień.
- **Surowce i kopalnie** – złoto, drewno, ruda, klejnoty; przejmuj kopalnie dla dziennego dochodu.
- **Obiekty** – skrzynie (złoto albo doświadczenie), kapliczki magii, ołtarze, kamienie wiedzy, magiczne studnie, artefakty i strzegący ich smok.
- **Potwory** pilnują pól wokół siebie, najgroźniejsze na środku mapy.
- **Taktyczne bitwy** na siatce 11×9: kolejka wg szybkości, kontrataki, strzelcy, latające jednostki, obrona, czekanie, czary bohatera i auto-walka.
- **Przeciwnik AI** – nekromanta Mortis z armią nieumarłych (szkielety, zombie, upiory, wampiry, lisze, mroczni rycerze) zbiera surowce, przejmuje kopalnie, poluje na bohatera i atakuje zamek.
- **Cel**: zdobądź wrogi zamek Mrokowice. Przegrywasz, tracąc swój zamek.
- 3 poziomy trudności.

## 💾 Zapis gry

Postęp zapisuje się **automatycznie w pamięci przeglądarki (localStorage)** na tym komputerze.
Wyczyszczenie historii / danych przeglądania usuwa zapis – zaczynasz od zera.
W menu można też pobrać zapis do pliku `.json` i wczytać go później.

## 🛠️ Technika

Czysty HTML + CSS + JavaScript (Canvas), bez bibliotek i bez kroku budowania.

| Plik | Zawartość |
|---|---|
| `index.html` | struktura ekranów |
| `style.css` | wygląd (ciemny motyw fantasy, responsywny) |
| `game.js` | generator mapy, mapa przygody, zamek, bitwy, AI, zapis |
