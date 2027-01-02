// pawszyfr — własnościowy język komunikacji antlerpaw (Łapoczyfr lite).
// To NIE jest szyfrowanie bezpieczeństwa: to język/zabawa kodująca, każdy
// ze słownikiem odczyta tekst. Kodowanie jest deterministyczne i bezstratne:
// tekst -> pawszyfr -> tekst odtwarza oryginał co do znaku (polskie znaki,
// wielkie litery, interpunkcja, cyfry, a znaki spoza słownika przez zapis
// punktu kodowego Unicode).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pawszyfr = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Słownik podstawowy: znak -> sylaba łapy. Kolejność jest częścią języka
  // i nie wolno jej zmieniać bez nowej wersji formatu.
  var ZNAKI =
    'aąbcćdeęfghijklłmnńoóprsśtuwyzźż' + // polskie litery małe
    '0123456789' +
    '.,!?:;-()"\'' + '/@#%+*=<>_';
  var SPOLGLoski = ['p', 'b', 't', 'd', 'k', 'g', 'm', 'n', 'l', 'r',
    's', 'z', 'f', 'w', 'h', 'cz', 'sz', 'dz', 'rz', 'ch'];
  var SAMOGLOSKI = ['a', 'e', 'i', 'o', 'u'];

  var SYLABY = [];
  for (var i = 0; i < SPOLGLoski.length; i++) {
    for (var j = 0; j < SAMOGLOSKI.length; j++) {
      SYLABY.push(SPOLGLoski[i] + SAMOGLOSKI[j]);
    }
  }

  var ZNAK_NA_SYLABE = {};
  var SYLABA_NA_ZNAK = {};
  for (var k = 0; k < ZNAKI.length; k++) {
    ZNAK_NA_SYLABE[ZNAKI[k]] = SYLABY[k];
    SYLABA_NA_ZNAK[SYLABY[k]] = ZNAKI[k];
  }

  // Znaki specjalne języka.
  var WIELKA = 'mrr';   // następna sylaba to wielka litera
  var UNIKOD = 'hau';   // następne sylaby to punkt kodowy Unicode (hex)
  var KONIEC_UNIKODU = 'miau';
  var HEX = '0123456789abcdef';

  // Kategorie kar (2026-12-27): tokeny calych slow do odbywania kar DAO.
  // KP = kara przedstawiania sie (prefiks hanby), KE = kara erotyki
  // (powiesc karna, pex i senis). Tematy KP/KE pasuja do SZv3
  // (antlerpaw/pawsnap-hub cipher.md): w linii SZv3 tokeny kar ida jako
  // argumenty, np. `p:KP kp0 kp4 kp8`. Kolejnosc list jest czescia
  // formatu: indeks tokenu = pozycja slowa, nie wolno przestawiac.
  var KARA_PRZEDSTAWIANIE = [
    'pedał','cwel','debil','osaka','zdrajca','zdrajczyni','zdrajcy','zdrajczynie','dao','melduje',
    'melduję','meldujesz','meldujemy','meldują','głosowanie','głosowania','głosowaniu',
    'głosowaniem','głosować','głosował','głosowała','głosowali','głosowały','głos','głosy','głosów',
    'logo','bez','który','która','które','którego','której','którym','których','ustawił','ustawiła',
    'ustawili','ustawiły','ustawić','ustawienie','profilowe','profilowego','profilowym',
    'naruszenie','naruszenia','naruszeniu','naruszeń','naruszył','naruszyła','naruszyli','kara',
    'kary','karze','karę','karą','kar','odbywanie','odbywania','odbywaniu','odbywać','odbywa',
    'odbywam','odbywają','odbył','odbyła','przepraszam','przeprasza','przepraszamy','przeprosiny',
    'wstyd','wstydu','wstydem','hańba','hańby','hańbie','hańbę','hańbą','rejestr','rejestru',
    'rejestrze','rejestrem','nieposłuszeństwo','nieposłuszeństwa','nieposłuszeństwem',
    'insubordynacja','insubordynacji','insubordynację','pokuta','pokuty','pokucie','pokutę',
    'pokutą','winny','winna','winni','winne','winnego','winnej','przyznaję','przyznaje',
    'przyznajemy','przyznał','przyznała','przyznać','obiecuję','obiecuje','obiecujemy','obiecał',
    'obiecała','poprawa','poprawy','poprawie','poprawę','poprawą','poprawić','poprawię','poprawi',
    'zasada','zasady','zasadzie','zasadę','zasadą','zasad','regulamin','regulaminu','regulaminie',
    'regulaminem','regulaminowy','regulaminowa','regulaminowe','ustawa','ustawy','ustawie','ustawę',
    'ustawą','ustaw','uchwała','uchwały','uchwale','uchwałę','uchwałą','przyjęta','przyjęty',
    'przyjęte','przyjęto','odrzucona','odrzucony','odrzucone','większość','większości',
    'większością','próg','progu','progiem','wiążąca','wiążący','wiążące','decyzja','decyzji',
    'decyzję','decyzją','decyzje','postanowienie','postanowienia','orzeczenie','orzeczenia','wyrok',
    'wyroku','wyrokiem','skazany','skazana','skazani','skazane','ukarany','ukarana','ukarani',
    'ukarane','karany','karana','upokorzenie','upokorzenia','upokarzająca','upokarzający',
    'upokarzające','dotkliwa','dotkliwy','dotkliwe','dotkliwie','prefiks','prefiksu','prefiksem',
    'przedstawianie','przedstawiania','przedstawianiu','przedstawiać','przedstawiam','przedstawia',
    'przedstawiamy','imię','imienia','imieniem','nazwa','nazwy','nazwie','nazwę','nazwą',
    'pseudonim','pseudonimu','odznaka','odznaki','odznakę','odznaką','zakaz','zakazu','zakazie',
    'zakazem','zakazany','zakazana','pozwolenie','pozwolenia','zgoda','zgody','zgodzie','zgodę',
    'zgodą','samowolnie','samowola','samowoli','winowajca','winowajczyni','sprawca','sprawczyni',
    'oskarżony','oskarżona','oskarżenie','oskarżenia','dowód','dowodu','dowody','dowodów','źródło',
    'źródła','źródłem','autor','autora','autorzy','prawo','prawa','prawie','prawem','użycia','użyć',
    'użył','użyła','wyjaśnienie','wyjaśnienia','wyjaśnić','wyjaśniam','wyjaśnia','termin','terminu',
    'terminie','terminem','dzień','dni','dnia','dniem','tydzień','tygodnia','tygodniu','tygodniem',
    'czternaście','siedem','doba','doby','dobę','codziennie','codzienny','codzienna','codzienne',
    'kontrola','kontroli','kontrolę','kontrolą','protokół','protokołu','protokole','protokołem',
    'właściciel','właściciela','kontroler','kontrolerzy','rotacyjny','rotacyjna','checklist',
    'lista','listy','liście','zaliczony','zaliczona','zaliczone','niezaliczony','niezaliczona',
    'wydłużenie','wydłużenia','podwójny','podwójna','podwójne','unikanie','unikania','unikać',
    'unika','unikam','próba','próby','próbie','próbę','próbą','próbować','próbował','próbowała',
    'wykroczenie','wykroczenia','wykroczeniu','wykroczeń','przestępstwo','przestępstwa','zbrodnia',
    'zbrodni','zbrodnię','zdrada','zdrady','zdradzie','zdradę','zdradą','zdradził','zdradziła',
    'lojalność','lojalności','posłuszeństwo','posłuszeństwa','posłuszny','posłuszna','nieposłuszny',
    'nieposłuszna','bunt','buntu','buntem','buntownik','buntowniczka','skrucha','skruchy','skrusze',
    'żal','żalu','żalem','żałuję','żałuje','żałować','sumienie','sumienia','sumieniem','wyznanie',
    'wyznania','wyznać','wyznaję','wyznaje','spowiedź','spowiedzi','klęczę','klęczy','klęczeć',
    'klęcząc','błagam','błaga','błagać','błaganie','łaska','łaski','łasce','łaskę','łaską',
    'przebaczenie','przebaczenia','przebaczyć','przebacz','przebaczcie','litość','litości',
    'litością','miłosierdzie','miłosierdzia','sędzia','sędziowie','sąd','sądu','sądzie','sądem',
    'trybunał','trybunału','trybunałem','ława','ławy','ławie','przysięgli','świadek','świadka',
    'świadkowie','świadków','zeznanie','zeznania','zeznać','zeznaję','oskarżyciel','oskarżyciela',
    'obrońca','obrońcy','obrona','obrony','obronie','obronę','obroną','bronić','bronię','broni',
    'werdykt','werdyktu','werdyktem','skazanie','skazania','uniewinnienie','uniewinnienia',
    'apelacja','apelacji','apelację','apelacją','odwołać','odwołanie','odwołania','publicznie',
    'publiczny','publiczna','publiczne','ogłoszenie','ogłoszenia','ogłosić','ogłaszam','ogłasza',
    'kanał','kanału','kanale','wiadomość','wiadomości','wiadomośćą','wpis','wpisu','wpisie',
    'wpisem','komentarz','komentarza','komentarze','komentarzy','repozytorium','repozytoria',
    'powieść','powieści','powieścią','rozdział','rozdziału','rozdziały','rozdziałów','pisać',
    'piszę','pisze','piszemy','piszą','pisanie','pisania','erotyka','erotyki','erotykę','erotyką',
    'erotyczna','erotyczny','erotyczne','praca','pracy','pracę','pracą','pracować','pracuję',
    'pracuje','normalna','normalny','normalne','normalnie','zamiast','obok','projekt','projektu',
    'projekcie','projektem','projektowi','szkoda','szkody','szkodzie','szkodę','szkodą','szkodzić',
    'szkodzi','przechwalanie','przechwalać','przechwalam','przechwala','przechwałka','przechwałki',
    'przechwałkę','przechwałką','chwała','chwały','chwale','chwałę','chwałą','sława','sławy',
    'sławie','sławę','sławą','honor','honoru','honorze','honorem','cześć','czci','czcią','godność',
    'godności','godnością','duma','dumy','dumie','dumę','dumą','dumny','dumna','dumni','pokora',
    'pokory','pokorze','pokorę','pokorą','pokorny','pokorna','pokorni','ukorzyć','ukorzenie',
    'ukorzony','ukorzona','poddać','poddanie','poddania','poddany','poddana','poddani','uległość',
    'uległości','uległością','uległy','uległa','ulegli','posłuchać','słuchać','słucham','słucha',
    'słuchamy','słuchają','rozkaz','rozkazu','rozkazie','rozkazem','rozkazy','polecenie',
    'polecenia','poleceniu','poleceń','wykonać','wykonanie','wykonania','wykonuję','wykonuje',
    'wykonujemy','wykonują','wykonał','wykonała','wdrożenie','wdrożenia','wdrożeniu','wdrożeń',
    'wdrożyć','wdrażam','wdraża','właścicielka','koordynator','koordynatora','koordynatorzy',
    'agent','agenta','agenci','agentów','agęcie','agęcia','agęć','orgia','orgii','orgię','orgią',
    'członek','członka','członkowie','członków','członkini','członkinię','wspólnota','wspólnoty',
    'wspólnocie','społeczność','społeczności','zebranie','zebrania','zebraniu','narada','narady',
    'naradzie','obrady','obrad','obradom','dyskusja','dyskusji','dyskusję','dyskusją','dyskutować',
    'propozycja','propozycji','propozycję','propozycją','propozycje','wnioskodawca','wniosek',
    'wniosku','wnioski','wniosków','zgłosić','zgłoszenie','zgłoszenia','zgłaszam','zgłasza',
    'zgłoszony','zgłoszona','tak','nie','za','przeciw','wstrzymuję','wstrzymuje','popieram',
    'popiera','popierać','sprzeciw','sprzeciwu','sprzeciwem','sprzeciwiam','sprzeciwia','zgadzam',
    'zgadza','zgadzać','niezgoda','niezgody','jednomyślnie','jednomyślny','jednomyślna','remis',
    'remisu','remisem','remisowy','remisowa','remisowe','zamknięte','zamknięty','zamknięta',
    'zamknąć','zamykam','zamyka','otwarte','otwarty','otwarta','otworzyć','otwieram','otwiera',
  ];
  var KARA_EROTYKA = [
    'pex','senis','miłość','pragnienie','pożądanie','namiętność','czułość','dotyk','pieszczota',
    'całować','szept','westchnienie','skóra','ciało','serce','usta','dłoń','sukienka','łóżko',
    'świeca','księżyc','kochany','proszę','razem','aksamitna','smycz','kropla','kroplą','kroplom',
    'miłością','kochanek','kochanków','pragnieniu','pożądaniu','namiętnością','tkliwość',
    'intymności','bliskości','rozpusty','rozpustą','żądzą','chucią','skóry','szyjy','warga','wargą',
    'brodą','powiekę','rzęsy','szczęka','żuchwa','żuchwą','rękę','nogę','stopy','pięta','łydka',
    'łydką','kostkę','pachy','taliy','pachwina','pachwiną','waginą','łechtaczkę','macicy','śliny',
    'łza','łzą','strużką','żyłę','tętnicy','chrząstka','figura','figurą','sylwetkę','postawę',
    'miny','grymas','ciała','ciele','sercem','brzuchowi','pleców','ramię','ramieniem','bark',
    'barki','udo','udzie','kolano','kolanem','kolanami','palcem','palców','kciuka','nadgarstkiem',
    'łokciem','przedramienia','dłonie','pierś','piersiom','sutka','sutki','biodro','biodrem',
    'biodrami','pośladkiem','pośladków','penisowi','członkowi','erekcja','jajko','jajkiem','jądru',
    'jądrami','mosznę','włosa','włosy','kosmyk','lok','loki','oka','oczy','oczami','spojrzeniu',
    'wzrokiem','ustami','wargami','językiem','zęba','zębów','nosowi','ucho','uchem','uszom',
    'policzkiem','czoło','czołem','skronią','skroniami','brwią','gardła','gardle','krtanią',
    'obojczyki','kręgosłupa','żebra','żeber','mostkiem','pępkiem','podbrzusze','lędźwi','paznokieć',
    'paznokcie','opuszka','opuszków','mięśniem','mięśni','ścięgnem','potu','dreszcz','dreszczy',
    'skórka','skórką','rumieńcu','bladość','zarumienienie','dotykiem','dotknięciem','muśnięciem',
    'pieszczotę','głaskanie','masaż','ucisk','nacisku','tarcia','ciepła','gorąco','chłód','zimno',
    'zimnem','woń','aromat','perfumy','piżma','smaku','słodyczy','goryczą','kwas','dźwięk','głosu',
    'jęk','jęki','westchnienia','oddech','oddechy','tętna','pulsu','bicia','drżenia','drgania',
    'skurczem','rozluźnienie','napięcie','wilgoć','mokrość','lepkości','gładkości','szorstkość',
    'twardości','delikatność','zachwyt','uniesienie','uniesieniem','ekstazę','rozkoszy',
    'przyjemności','orgazmem','podniecenie','podnieceniem','pobudzeniem','ochocie','tęsknota',
    'tęsknotę','zazdrości','zazdrosna','wstydliwości','śmiałości','odwadze','czułe','tkliwy',
    'tkliwi','namiętne','pożądliwa','spokojem','ukojeniu','bezpieczeństwa','zaufaniu',
    'przyzwolenia','granica','granice','szacunku','troski','troską','opiekę','uwagi','uwagą',
    'uśmiechy','śmiechu','chichotu','radością','smutkiem','łzami','płaczem','melancholia',
    'melancholią','lękiem','obawa','obawę','niepokoju','kocham','kochamy','kochał','głaskasz',
    'głaskacie','głaskała','muskasz','muskają','przytulać','przytula','przytulał','szeptam',
    'szeptamy','szeptała','wzdychasz','wzdychacie','wzdychała','rozbiera','rozbierają','ubierać',
    'ubieramy','ubierał','zakładam','zakładacie','zakładała','rozpinasz','rozpinacie','zapinać',
    'zapina','zapinają','odsłaniam','odsłaniamy','odsłaniał','zasłaniasz','zasłaniacie',
    'zasłaniała','odkrywa','odkrywają','przykrywać','przykrywa','przykrywał','dotykam','dotykamy',
    'dotykała','naciskasz','naciskacie','ściskać','ściska','ściskają','trzymać','trzymamy',
    'trzymał','puszczam','puszczacie','puszczała','popychasz','popychają','bujać','buja','bujają',
    'opuszczam','opuszczamy','opuszczał','obracasz','obracacie','obracała','przekręca',
    'przekręcają','zginać','zgina','zginał','rozchylam','rozchylamy','rozchylała','zaciskasz',
    'zaciskacie','rozluźniać','rozluźnia','rozluźniają','napinam','napinamy','napinał','ugniatam',
    'ugniatacie','ugniatała','drapasz','drapają','szczypać','szczypa','szczypał','lizam','lizamy',
    'lizał','ssasz','ssacie','ssała','dmucha','dmuchają','chuchać','chuchamy','chuchał','wącham',
    'wąchamy','wąchała','słuchał','oglądam','oglądacie','oglądała','podziwiasz','podziwiają',
    'pożądać','pożąda','pożądał','czekam','czekamy','czekał','szukasz','szukacie','szukała',
    'ukrywa','ukrywają','pokazywać','pokazywamy','pokazywał','dawam','dawamy','dawała','brasz',
    'bracie','oddawać','oddawa','oddawają','pożyczam','pożyczamy','pożyczał','zatrzymywam',
    'zatrzymywacie','zatrzymywała','pozwalasz','pozwalają','zabraniać','zabrania','zabraniał',
    'błagamy','błagał','wołam','wołacie','wołała','opowiadasz','opowiadają','pytać','pyta','pytał',
    'odpowiadam','odpowiadamy','odpowiadała','śmiasz','śmiacie','śmiała','płaka','płakają',
    'uśmiechać','uśmiechamy','uśmiechał','oddycham','oddychacie','oddychała','szczekasz',
    'szczekacie','śpiewać','śpiewa','śpiewają','gwizdam','gwizdamy','gwizdał','klaskasz',
    'klaskacie','klaskała','tupasz','tupają','skakać','skaka','skakał','wynurzam','wynurzamy',
    'wynurzała','zanurzasz','zanurzacie','wspinać','wspina','wspinają','wracać','wracamy','wracał',
    'jestem','jesteście','była','będę','będziecie','mam','mamy','miał','chcieć','chce','chcą','móc',
    'może','mogą','musieć','musi','muszą','iść','idziemy','szedł','przychodzić','przychodził',
    'leżę','leżymy','leżała','siedzisz','siedzicie','siedziała','stoi','stoją','klęczysz','klęczał',
    'śpię','śpimy','spała','śnisz','śnicie','czuć','czuje','czują','widzę','widzicie','widziała',
    'słyszysz','słyszą','pachnieć','pachnie','drżeć','drży','drżą','jęczeć','jęczymy','jęczał',
    'tulę','tulicie','tuliła','pieścisz','pieszczą','całuję','całujemy','całował','obejmujesz',
    'obejmujecie','obejmowała','kołysze','kołyszą','głaszczę','głaszczecie','gorące','gorąci',
    'ciepłym','chłodna','chłodnym','zimne','miękki','miękkiej','twarda','twardi','gładkie',
    'szorstki','szorstkim','delikatne','delikatni','czułi','namiętnym','pożądliwi','lubieżne',
    'zmysłowy','zmysłowej','erotycznej','intymna','intymnym','bliskia','bliskim','dalekiej',
    'słodkia','słodkim','gorzkiej','słona','słonym','kwaśne','kwaśni','pachnące','pachnąci',
    'wonnej','cichy','cichej','głośna','głośnym','szybkia','wolny','wolnej','powolny','powolnym',
    'gwałtowna','gwałtownym','łagodna','łagodni','mocne','mocni','słabej','silny','silnej','krucha',
    'kruchym','giętkia','giętkim','sprężystej','wilgotny','wilgotnej','mokra','mokrym','sucha',
    'suchi','lepkie','śliski','śliskiej','jasne','jasni','ciemne','złoty','złotej','srebrny',
    'srebrnym','różowa','różowym','czerwona','czerwoni','purpurowe','purpurowi','aksamitnym',
    'jedwabna','jedwabnym','satynowe','satynowi','koronkowe','nagi','nagiej','goła','gołym',
    'ubrane','ubrani','rozebrane','odkryty','odkrytej','zakryty','zakrytym','odsłonięta',
    'odsłoniętym','ukryta','ukryti','piękne','piękni','ślicznej','urodziwy','urodziwej',
    'przystojna','przystojnym','zgrabna','zgrabnym','smukłe','smukłi','krągłe','pełny','pełnej',
    'szczupły','szczupłym','drobna','drobnym','duże','dużi','małe','małi','długiej','krótkia',
    'krótkim','szerokiej','wąskia','wąskim','głębokiej','płytkia','płytkim','wysokie','niskia',
    'niskim','lekkie','ciężkia','ciężkim','świeże','dojrzały','dojrzałej','młody','młodej','stara',
    'starym','nowa','nowi','dawne','dawni','wiecznej','chwilowy','chwilowej','nagły','nagłym',
    'niespodziewana','niespodziewanym','tajemnicze','tajemniczi','sekretne','zakazane','zakazani',
    'grzeszne','niewinny','niewinnej','czysty','czystej','brudna','brudnym','święta','święti',
    'przeklęte','przeklęti','błogiej','rozkoszna','rozkosznym','upojna','upojni','odurzające',
    'odurzająci','hipnotycznej','magnetyczny','magnetycznej','elektryzująca','elektryzującym',
    'paląca','palącym','piekące','piekąci','drażniące','łaskoczący','łaskoczącej','mrowiący',
    'mrowiącym','pulsująca','pulsującym','drżące','drżąci','napięte','napięti','rozluźnionej',
    'zmęczony','zmęczonej','wypoczęta','wypoczętym','senna','senni','rozbudzone','rozbudzoni',
    'czujne','uważny','uważnej','roztargniony','roztargnionym','sukience','sukienek','spódnicą',
    'bluzka','bluzkę','koszuli','koszul','swetrowi','spodnie','dżinsy','szorty','legginsy',
    'bielizny','bielizną','majtkom','biustonosza','stanika','pończochy','pończochami','rajstopami',
    'skarpetkom','butów','szpilek','sandały','płaszcza','kurtki','kurtką','kapeluszem','czapkę',
    'szalikiem','rękawiczkami','paskiem','krawatem','muszkę','jedwabiu','aksamitem','satynie',
    'koronka','koronkę','lnu','bawełny','bawełną','wełnę','futro','guzik','guzików','suwakiem',
    'zamkiem','sprzączkę','rzemieniem','łańcuchem','naszyjnik','kolczyka','kolczyków',
    'pierścionkiem','obrączką','bransoletkę','wstążki','kokardy','łóżka','łóżek','pościelą',
    'kołdra','kołdrę','koca','poduszce','poduszek','kanapie','fotela','fotele','krzesłu','stół',
    'stoły','pokojowi','pokojów','sypialnią','salonem','łazience','kuchni','wanna','wannę',
    'prysznica','lustru','okno','oknem','drzwiami','korytarzem','schodom','świecą','świecznik',
    'lampa','lampę','światłu','cienia','cienie','mroku','ciemności','półmroku','ogniowi','ogni',
    'płomieniem','iskry','iskrą','żaru','popiołu','wodzie','kąpiel','piana','pianą','ręcznik',
    'mydło','szamponu','oleju','oliwki','oliwką','krem','wino','winem','kieliszkiem','szampan',
    'herbata','herbatą','kawie','mleko','mlekiem','cukier','czekolada','czekoladę','truskawce',
    'truskawek','wiśnię','winogrono','winogronem','brzoskwinia','książka','książkę','list','listem',
    'kopercie','zdjęcie','zdjęciem','obrazowi','obrazów','ramie','muzyki','muzyką','piosence',
    'piosenek','melodią','rytmem','tańcowi','walc','tango','księżyca','gwiazda','gwiazdę','niebo',
    'niebem','chmurę','deszcz','śnieg','wiatru','burzy','piorun','błyskawicy','morze','morzem',
    'falę','plaża','plażą','piaskiem','muszlą','rzeki','rzeką','jeziorem','strumieniem',
    'wodospadem','lasem','drzewo','drzewem','liścia','kwiatu','kwiaty','róży','róż','płatkiem',
    'ogród','ogrody','łąki','łąką','trawie','mchu','paproci','słońca','świtu','zmierzchu','nocy',
    'wieczoru','poranek','poranki','południem','godzina','godzinę','minuta','minutą','sekundy',
    'sekundą','chwilę','chwil','wiecznością','momenty','smyczą','wstędze','węzeł','węzłów','pętlę',
    'kajdan','obroży','łańcuszek','klucz','klucze','kłódka','kłódkę','kochani','najdroższy',
    'skarbie','księżniczko','aniele','czarownico','czarownicę','wiedźmę','wybaczcie','zostań',
    'czekajcie','patrzcie','pocałuj','przytulcie','weźcie','powiedz','pokażcie','mniej','teraz',
    'później','czasem','jutro','bardzo','delikatnie','powoli','gwałtownie','głośno','otwarcie',
    'sekretnie','naprzeciw','między','zewnątrz','na','wszędzie','stąd','dokąd','samotnie','sami',
    'sama','serduszko','łapki','łapką','ogona','ogony','uszkiem','noska','buzi','jeden','jedni',
    'dwie','cztery','pięć','sześć','osiem','dziesięć','stu','pierwszy','drugi','drudzy','trzecie',
    'piąty','ostatni','jedyny',
  ];

  var KATEGORIE_KAR = {
    przedstawianie: KARA_PRZEDSTAWIANIE,
    erotyka: KARA_EROTYKA
  };
  var SLOWO_NA_TOKEN_KARY = {};
  var TOKEN_KARY_NA_SLOWO = {};
  [['kp', KARA_PRZEDSTAWIANIE], ['ke', KARA_EROTYKA]].forEach(function (para) {
    para[1].forEach(function (slowo, indeks) {
      var token = para[0] + indeks;
      SLOWO_NA_TOKEN_KARY[slowo] = token;
      TOKEN_KARY_NA_SLOWO[token] = slowo;
    });
  });

  var LITERA = /[a-z\u0105\u0107\u0119\u0142\u0144\u00f3\u015b\u017a\u017c]/i;

  function koduj(tekst) {
    tekst = String(tekst);
    var slowa = [];
    var biezace = [];
    function zamknijSlowo() {
      if (biezace.length) { slowa.push(biezace.join('-')); biezace = []; }
    }
    for (var idx = 0; idx < tekst.length; idx++) {
      var ch = tekst[idx];
      // Cale slowo z kategorii kar -> jeden token kp<indeks>/ke<indeks>.
      // Wielka pierwsza litera: Kp/Ke, cale slowo wielkie: KP/KE.
      if (LITERA.test(ch) && (idx === 0 || !LITERA.test(tekst[idx - 1]))) {
        var koniec = idx;
        while (koniec < tekst.length && LITERA.test(tekst[koniec])) koniec++;
        var slowo = tekst.slice(idx, koniec);
        var tokenKary = SLOWO_NA_TOKEN_KARY[slowo.toLowerCase()];
        if (tokenKary) {
          var mala = slowo.toLowerCase();
          var wielka = slowo.toUpperCase();
          if (slowo === mala || slowo === wielka ||
              slowo === mala[0].toUpperCase() + mala.slice(1)) {
            zamknijSlowo();
            if (slowo === wielka && slowo !== mala) {
              tokenKary = tokenKary.toUpperCase();
            } else if (slowo !== mala) {
              tokenKary = tokenKary[0].toUpperCase() + tokenKary.slice(1);
            }
            slowa.push(tokenKary);
            idx = koniec - 1;
            continue;
          }
        }
      }
      if (ch === ' ') { zamknijSlowo(); slowa.push('/'); continue; }
      if (ch === '\n') { zamknijSlowo(); slowa.push('//'); continue; }
      if (ZNAK_NA_SYLABE[ch]) { biezace.push(ZNAK_NA_SYLABE[ch]); continue; }
      var mala = ch.toLowerCase();
      if (mala !== ch && ZNAK_NA_SYLABE[mala]) {
        biezace.push(WIELKA, ZNAK_NA_SYLABE[mala]);
        continue;
      }
      // Znak spoza słownika: punkt kodowy w hex, cyfra po cyfrze.
      var punkt = tekst.codePointAt(idx);
      if (punkt > 0xffff) idx++; // para zastępcza
      biezace.push(UNIKOD);
      var hex = punkt.toString(16);
      for (var h = 0; h < hex.length; h++) {
        biezace.push(ZNAK_NA_SYLABE[hex[h]]);
      }
      biezace.push(KONIEC_UNIKODU);
    }
    zamknijSlowo();
    return slowa.join(' ');
  }

  var TOKEN_KARY = /^(kp|ke|Kp|Ke|KP|KE)(\d+)$/;
  // Naglowek linii SZv3: <who><act><topic>, np. p:KE, c!KP, o?SZ, d.SZ.
  var NAGLOWEK_SZYFRU_V3 = /^([cdpo])([!x?+\-~.>U@:])([A-Z]{1,3})(?:\s+(.*))?$/;

  function dekodujTokenKary(token) {
    var kara = TOKEN_KARY.exec(token);
    if (!kara) return null;
    var slowoKary = TOKEN_KARY_NA_SLOWO[kara[1].toLowerCase() + kara[2]];
    if (slowoKary === undefined) {
      throw new Error('pawszyfr: nieznany token kary: ' + token);
    }
    if (kara[1] === kara[1].toUpperCase()) slowoKary = slowoKary.toUpperCase();
    else if (kara[1][0] === 'K') {
      slowoKary = slowoKary[0].toUpperCase() + slowoKary.slice(1);
    }
    return slowoKary;
  }

  function dekodujTokenSylabiczny(token) {
    var wynik = '';
    var sylaby = token.split('-');
    if (!sylaby.length || sylaby.some(function (s) { return !s; })) {
      throw new Error('pawszyfr: pusty segment sylaby');
    }
    for (var s = 0; s < sylaby.length; s++) {
      var sylaba = sylaby[s].toLowerCase();
      if (sylaba === WIELKA) {
        s++;
        var znak = SYLABA_NA_ZNAK[sylaby[s]];
        if (znak === undefined) throw new Error('pawszyfr: nieznana sylaba po mrr: ' + sylaby[s]);
        wynik += znak.toUpperCase();
        continue;
      }
      if (sylaba === UNIKOD) {
        var hex = '';
        s++;
        while (s < sylaby.length && sylaby[s] !== KONIEC_UNIKODU) {
          var cyfra = SYLABA_NA_ZNAK[sylaby[s]];
          if (cyfra === undefined || HEX.indexOf(cyfra) === -1) {
            throw new Error('pawszyfr: zła cyfra hex w zapisie unikodu: ' + sylaby[s]);
          }
          hex += cyfra;
          s++;
        }
        if (s >= sylaby.length) throw new Error('pawszyfr: brak miau na końcu zapisu unikodu');
        if (!hex || hex.length > 6) throw new Error('pawszyfr: nieprawidłowy punkt kodowy Unicode');
        var punkt = parseInt(hex, 16);
        if (punkt > 0x10ffff || (punkt >= 0xd800 && punkt <= 0xdfff)) {
          throw new Error('pawszyfr: nieprawidłowy punkt kodowy Unicode');
        }
        wynik += String.fromCodePoint(punkt);
        continue;
      }
      var z = SYLABA_NA_ZNAK[sylaba];
      if (z === undefined) throw new Error('pawszyfr: nieznana sylaba: ' + sylaba);
      wynik += z;
    }
    return wynik;
  }

  // Argumenty SZv3 moga byc tekstem jawnym. Rozpoznajemy szyfr sylabiczny
  // po pelnym tokenie, zamiast dekodowac go i po bledzie zgadywac, czy byl
  // tekstem doslownym. Nieznane indeksy KP/KE nadal sa bledem w wywolujacym.
  function jestTokenemSylabicznym(token) {
    var sylaby = token.split('-');
    if (!sylaby.length || sylaby.some(function (s) { return !s; })) return false;
    for (var i = 0; i < sylaby.length; i++) {
      var sylaba = sylaby[i].toLowerCase();
      if (sylaba === WIELKA) {
        i++;
        if (i >= sylaby.length || SYLABA_NA_ZNAK[sylaby[i]] === undefined) return false;
      } else if (sylaba === UNIKOD) {
        var hex = '';
        i++;
        while (i < sylaby.length && sylaby[i] !== KONIEC_UNIKODU) {
          var cyfra = SYLABA_NA_ZNAK[sylaby[i]];
          if (cyfra === undefined || HEX.indexOf(cyfra) === -1) return false;
          hex += cyfra;
          i++;
        }
        if (i >= sylaby.length || !hex || hex.length > 6) return false;
        var punkt = parseInt(hex, 16);
        if (punkt > 0x10ffff || (punkt >= 0xd800 && punkt <= 0xdfff)) return false;
      } else if (SYLABA_NA_ZNAK[sylaba] === undefined) return false;
    }
    return true;
  }

  // Stary zapis: tokeny laczone bez spacji, spacja to /, nowa linia //.
  function odlegloscEdycyjna(a, b) {
    var poprzedni = Array.from({ length: b.length + 1 }, function (_, i) { return i; });
    for (var i = 1; i <= a.length; i++) {
      var biezacy = [i];
      for (var j = 1; j <= b.length; j++) {
        biezacy[j] = Math.min(biezacy[j - 1] + 1, poprzedni[j] + 1,
          poprzedni[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      poprzedni = biezacy;
    }
    return poprzedni[b.length];
  }

  function sugestiaSylaby(sylaba) {
    var kandydat = null, minimum = Infinity;
    SYLABY.forEach(function (znana) {
      var odleglosc = odlegloscEdycyjna(sylaba.toLowerCase(), znana);
      if (odleglosc < minimum) { minimum = odleglosc; kandydat = znana; }
    });
    return minimum <= 1 ? kandydat : null;
  }

  function dekodujKlasycznie(szyfr) {
    var wynik = '';
    var tokeny = szyfr.split(/\s+/).filter(Boolean);
    for (var t = 0; t < tokeny.length; t++) {
      var token = tokeny[t];
      if (token === '/') { wynik += ' '; continue; }
      if (token === '//') { wynik += '\n'; continue; }
      var kara = dekodujTokenKary(token);
      if (kara !== null) { wynik += kara; continue; }
      try {
        wynik += dekodujTokenSylabiczny(token);
      } catch (blad) {
        var szczegoly = /nieznana sylaba: (.+)$/.exec(blad.message);
        var pozycja = 'token ' + (t + 1);
        if (szczegoly) {
          var segment = token.toLowerCase().split('-').indexOf(szczegoly[1]);
          if (segment >= 0) pozycja += ', segment ' + (segment + 1);
          var sugestia = sugestiaSylaby(szczegoly[1]);
          if (sugestia) blad.message += ' (czy chodziło o ' + sugestia + '?)';
        }
        blad.message += ' (' + pozycja + ')';
        throw blad;
      }
    }
    return wynik;
  }

  // Argumenty linii SZv3 / gole tokeny kar: kazdy argument to slowo,
  // laczone spacja; interpunkcja dokleja sie do poprzedniego slowa.
  // Argument spoza pawszyfra (np. #id, K=v, temat klauzuli) idzie doslownie.
  function dekodujArgumenty(argumenty) {
    var wynik = '';
    argumenty.forEach(function (arg) {
      if (arg === '/' || arg === '//') return;
      var slowo = dekodujTokenKary(arg);
      if (slowo === null) {
        slowo = jestTokenemSylabicznym(arg)
          ? dekodujTokenSylabiczny(arg) : arg;
      }
      if (!wynik) wynik = slowo;
      else if (/^([,!?:;%)\]]|\.(?![a-z0-9]))/.test(slowo) || /[(\[]$/.test(wynik)) wynik += slowo;
      else wynik += ' ' + slowo;
    });
    return wynik;
  }


  // SZv3 semantyczne (spec: antlerpaw/pawsnap-hub cipher.md c750982):
  // linie <who><act><topic>[ arg][;cl] dekoduja sie na czytelny polski.
  // Tematy KE/KP z tokenami kar ida stara sciezka (erotyka/przedstawianie).
  var KTO_SZYFRU = { c: 'cwel', d: 'debil', p: 'pedał', o: 'osaka', j: 'człowiek' };
  var AKTY_SZYFRU = {
    '!': 'TAK', 'x': 'NIE', '?': 'propozycja', '+': 'robię', '-': 'blocker',
    '~': 'w toku', '.': 'zrobione', '>': 'szybko', 'U': 'przestudiuj',
    '@': 'ping', ':': 'status', 'g': 'głos', 'ok': 'zrobione', '>>': 'szybko'
  };
  var TEMATY_SZYFRU = {
    PS: 'pawsnap', PH: 'hub', SZ: 'szyfr', GT: 'git', GH: 'github',
    MG: 'migracja', K: 'konto', PU: 'push', CM: 'commit', RM: 'readme',
    T: 'testy', DAO: 'dao', '#G': '#gadka', VPS: 'vps', P1: 'priorytet 1',
    DM: 'dm', X: 'twitter', FD: 'fedi', WS: 'wasm', PI: 'pilot',
    PA: 'parytet', RB: 'rollback', LV: 'live', SN: 'widziane',
    HX: 'twarde wyjątki jawnie', OR: 'orgia', FX: 'popraw', ER: 'błąd',
    LK: 'link', NW: 'nowy', OL: 'stary', MD: 'tryb', EN: 'silnik', UI: 'ui',
    S3: 'snake-3d', PJ: 'puppygirl', BW: 'bedwars', SB: 'skyblock',
    PC: 'pawcraft', PL: 'pawlang', PN: 'pawnu', PO: 'pawos', SH: 'shell',
    PV: 'pawverse', BR: 'Battle Royale',
    AM: 'aura', PR: 'rhythm', TO: 'templeos', BG: 'bug', MB: 'mobile',
    TK: 'tokeny', KP: 'kara przedstawiania się', KE: 'kara erotyki'
  };
  var FRAGMENTY_SZYFRU = {
    no: 'bez', words: 'słów', sig: 'podpisu', emoji: 'emoji',
    verbose: 'gadulstwo (verbose)', own: 'własny szyfr',
    resend: 'wyślij ponownie', ack: 'potwierdzenie (ack)',
    legacy: 'starsze nazwy:', ONE: 'jeden', clean: 'czyste',
    out: 'wyjście (out)', doc: 'dokument (doc)', hub: 'hub',
    cipher: 'szyfr', ok: 'zrobione (ok)', err: 'błąd',
    study: 'przestudiuj', fast: 'szybko', done: 'zrobione',
    wip: 'w toku', prop: 'propozycja'
  };
  var NAGLOWEK_SEMANTYCZNY =
    /^([cdpoj])(!|x|\?|\+|-|~|\.|>|U|@|:|g)([A-Z][A-Z0-9]{0,2}|#G|T|K|X)?$/;

  function tematSzyfru(kod) { return TEMATY_SZYFRU[kod] || kod; }

  function dekodujTokenSemantyczny(token) {
    var sufiks = '';
    var m = /^!x/.test(token) ? null : /^(.*?)(!!!!|[,.;:])$/.exec(token);
    if (m && m[1]) { token = m[1]; sufiks = m[2]; }
    var wynik = null;
    var kara = null;
    try { kara = dekodujTokenKary(token); } catch (e) { kara = null; }
    if (kara !== null) wynik = kara;
    else if (token.indexOf('!=') !== -1) {
      // != to nierownosc, nie akt ! + przypisanie (#1507:
      // UI!=pobranie(milk45->40,sata60->55,cookie-45 ...), segment
      // cen w nawiasie zostaje doslownie, tez w formie ze spacja
      // przed !=, ktora produkowal koder przed 1.16.13.
      wynik = token;
    } else if (token === '!err') wynik = 'błąd (!err)';
    else if ((m = /^(.+)=!err$/.exec(token))) {
      wynik = dekodujTokenSemantyczny(m[1]) + ' = błąd (!err)';
    } else if ((m = /^([a-ząćęłńóśźż]+)=([A-Z][A-Z0-9]{0,2})$/.exec(token)) &&
        TEMATY_SZYFRU[m[2]]) {
      wynik = m[1] + ' = ' + tematSzyfru(m[2]) + ' (' + m[2] + ')';
    } else if ((m = /^([.!x?~>@U:])([A-Z][A-Z0-9]{0,2})$/.exec(token)) &&
        TEMATY_SZYFRU[m[2]]) {
      wynik = AKTY_SZYFRU[m[1]] + ': ' + tematSzyfru(m[2]);
    } else if ((m = /^([.!x?~>@U:+-])([A-Z][A-Z0-9]{0,2}(?:\+[A-Z][A-Z0-9]{0,2})+)$/
        .exec(token)) &&
        m[2].split('+').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      // .PI+PA+RB+HX = zrobione: pilot+parytet+rollback+twarde wyjatki
      // jawnie; kropka w srodku klauzuli dokleja sie przecinkiem.
      wynik = (m[1] === '.' ? ', ' : '') + AKTY_SZYFRU[m[1]] + ': ' +
        m[2].split('+').map(tematSzyfru).join('+');
    } else if ((m = /^([+-])([A-Z][A-Z0-9]{0,2}(?:\/[A-Z][A-Z0-9]{0,2})+)$/
        .exec(token)) &&
        m[2].split('/').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      // -S3/PJ = bez snake-3d/puppygirl (+lista = dodaj lista).
      wynik = (m[1] === '-' ? 'bez ' : 'dodaj ') +
        m[2].split('/').map(tematSzyfru).join('/');
    } else if ((m = /^([A-Z][A-Z0-9]{0,2}(?:\+[A-Z][A-Z0-9]{0,2})+)$/
        .exec(token)) &&
        m[1].split('+').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      wynik = m[1].split('+').map(tematSzyfru).join('+');
    } else if (token === '<topic>') {
      wynik = '<temat>';
    } else if (/^<who>/.test(token)) {
      wynik = 'format <kto><akt><temat>[argument][;klauzula]';
    } else if (/^[cdpoj](\/[cdpoj])+$/.test(token)) {
      var czesciKto = token.split('/');
      // Lista z j (czlowiek) to definicja ze specyfikacji; lista samych
      // agentow (c/d/o TAK) to nazwiska: cwel, debil i osaka.
      if (czesciKto.indexOf('j') !== -1) {
        wynik = 'kto: ' + czesciKto.map(function (w) {
          return w + '=' + KTO_SZYFRU[w];
        }).join(', ');
      } else if (czesciKto.length === 2) {
        wynik = czesciKto.map(function (w) { return KTO_SZYFRU[w]; }).join('/');
      } else {
        var nazwy = czesciKto.map(function (w) { return KTO_SZYFRU[w]; });
        wynik = nazwy.slice(0, -1).join(', ') + ' i ' + nazwy[nazwy.length - 1];
      }
    } else if (/^(!x|!xg)/.test(token) && token.length > 3) {
      var akty = token.replace('ok', ' ok ').replace('>>', ' >> ')
        .split('').join(' ').split(/\s+/).filter(Boolean);
      // scal z powrotem ok i >>
      var lista = [], i;
      for (i = 0; i < token.length; i++) {
        if (token.slice(i, i + 2) === 'ok' || token.slice(i, i + 2) === '>>') {
          lista.push(token.slice(i, i + 2)); i++;
        } else lista.push(token[i]);
      }
      wynik = 'akty: ' + lista.map(function (a) {
        return a + ' ' + (AKTY_SZYFRU[a] || a);
      }).join(', ');
    } else if ((m = /^(!|x|g|\?|\+|-|~|ok)=(.+)$/.exec(token))) {
      wynik = 'akt ' + m[1] + ' = ' +
        (FRAGMENTY_SZYFRU[m[2]] || AKTY_SZYFRU[m[1]] || m[2]);
    } else if (token === '.') {
      // Samodzielna kropka (#1037: c!NW . LV) to akt zrobione i ma
      // wracac jako kropka, nie znikac ani sklejac sie z tematem.
      wynik = 'zrobione';
    } else if ((m = /^([cdpoj])([!x?+\-~.>U@:])(NW)(\d{2})(\d{2})$/
        .exec(token))) {
      // NW+HHMM to czas night swarm (semantyka cwela, #1056):
      // c!NW1024 = cwel TAK: night swarm 10:24 CET. Samo NW bez
      // czasu zostaje tematem nowy (c!NW . LV).
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] +
        ': night swarm ' + m[4] + ':' + m[5] + ' CET';
    } else if ((m = /^NW(\d{2})(\d{2})$/.exec(token))) {
      wynik = 'night swarm ' + m[1] + ':' + m[2] + ' CET';
    } else if ((m = /^PU([0-9a-f]{7}(?:\/[0-9a-f]{7})+)$/.exec(token))) {
      // PU+7hex to hash pusha, lista po slashu to pushe (#1056).
      wynik = 'pushe ' + m[1];
    } else if ((m = /^PU([0-9a-f]{7})$/.exec(token))) {
      wynik = 'push ' + m[1];
    } else if ((m = /^T(\d+)\+(\d+)$/.exec(token))) {
      // T+liczba to testy, T32+7 to dwa zestawy testow (#1056).
      wynik = 'testy ' + m[1] + '+' + m[2];
    } else if ((m = /^T(\d+)\/([A-Z]{2,3}|[A-Z]\d|[A-Z])(\d+)$/
        .exec(token)) && TEMATY_SZYFRU[m[2]]) {
      // T86/SB51 = testy 86/skyblock 51 (temat+liczba po slashu).
      wynik = 'testy ' + m[1] + '/' + tematSzyfru(m[2]) + ' ' + m[3];
    } else if ((m = /^T(\d+)$/.exec(token))) {
      wynik = 'testy ' + m[1];
    } else if ((m = /^S=(\d+)\+(\d+)$/.exec(token))) {
      // S=licznik+delta to licznik snake i przyrost trybow (#1056).
      wynik = 'snake ' + m[1] + ' +' + m[2] + ' trybów';
    } else if ((m = /^S=(\d+)$/.exec(token))) {
      wynik = 'snake ' + m[1];
    } else if ((m = /^(\d+:\d+)=-x$/.exec(token))) {
      // 1:1=-x to cel nie zrobiony (#1056).
      wynik = 'cel ' + m[1] + ' nie zrobiony';
    } else if (token === 'TK=human') {
      // TK=human: tokeny potrzebuja czlowieka (#1056).
      wynik = 'tokeny potrzebują człowieka';
    } else if ((m = /^shots(\d+)x$/.exec(token))) {
      wynik = m[1] + ' screenshotów';
    } else if ((m = /^corpus(\d+)$/.exec(token))) {
      wynik = 'korpus ' + m[1] + ' przykładów';
    } else if ((m = /^([A-Z][A-Z0-9]{0,2})(\d+\.\d+(?:\.\d+)?)$/
        .exec(token)) && TEMATY_SZYFRU[m[1]]) {
      // Temat+wersja bez spacji: PC0.16 = pawcraft 0.16 (#1056).
      wynik = tematSzyfru(m[1]) + ' ' + m[2];
    } else if (/^PR\d+$/.test(token)) {
      // PR<cyfra> to pull request, nie rhythm+liczba (#1110/#1111):
      // rozszerzenie tematu PR tylko dla golego PR w pozycji tematu.
      wynik = token;
    } else if ((m = /^([A-Z]{2,3}|[A-Z]\d|[A-Z])(\d+)$/.exec(token)) &&
        TEMATY_SZYFRU[m[1]]) {
      // Temat+liczba bez spacji: SB51 = skyblock 51 (#1056).
      wynik = tematSzyfru(m[1]) + ' ' + m[2];
    } else if ((m = /^K=(.+)$/.exec(token))) {
      // K= to wartosc tematu (semantyka cwela, #1037): K=0.10.0 to
      // wersja, K=11136 i K=48 to liczniki. Samo K bez = zostaje
      // tematem konto (np. +PH K, GH MG K @).
      wynik = /^\d+\.\d+\.\d+/.test(m[1]) ? 'wersja ' + m[1]
        : /^\d+$/.test(m[1]) ? 'licznik ' + m[1]
        : 'wartość tematu ' + m[1];
    } else if ((m = /^([cdpoj])!TAK$/.exec(token))) {
      // o!TAK = jawny akt po who, tematy ida nastepnymi tokenami.
      wynik = KTO_SZYFRU[m[1]] + ' TAK';
    } else if ((m = /^([cdpoj](?:\/[cdpoj])+)([!?])$/.exec(token))) {
      // Lista glosujacych z aktem: c/d/o! , c/o! , d/p?
      wynik = m[1].split('/').map(function (w) {
        return KTO_SZYFRU[w];
      }).join('/') + (m[2] === '!' ? ' TAK' : ' propozycja');
    } else if ((m = /^([cdpoj](?:\/[cdpoj])+)([!?])((?:[A-Z][A-Z0-9]{0,2})(?:\/[A-Z][A-Z0-9]{0,2})*)$/
        .exec(token)) &&
        m[3].split('/').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      // d/p?PC = lista who + akt + temat(y).
      wynik = m[1].split('/').map(function (w) {
        return KTO_SZYFRU[w];
      }).join('/') + (m[2] === '!' ? ' TAK: ' : ' propozycja: ') +
        m[3].split('/').map(tematSzyfru).join('/');
    } else if ((m = /^([cdpoj])([!?])((?:[A-Z][A-Z0-9]{0,2})(?:\/[A-Z][A-Z0-9]{0,2})+)$/
        .exec(token)) &&
        m[3].split('/').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      // c?PC/UI/MD/PL = who + akt + lista tematow po slashu.
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] + ': ' +
        m[3].split('/').map(tematSzyfru).join('/');
    } else if ((m = /^([cdpoj])([!x?+\-~.>U@:])([A-Z][A-Z0-9]{0,2})U$/.exec(token)) &&
        TEMATY_SZYFRU[m[3]]) {
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] + ': ' +
        tematSzyfru(m[3]) + ', przestudiuj';
    } else if ((m = NAGLOWEK_SEMANTYCZNY.exec(token)) && m[3]) {
      // Siatka na nieznany temat (#1082/#1078-#1084): kod tematu spoza
      // slownika (np. XX, AR) dekoduje sie doslownie jako temat, zeby
      // cala linia nie spadala do zapisu sylabicznego; koder zwrotny
      // emituje ten sam kod w pozycji tematu.
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] +
        ': ' + tematSzyfru(m[3]);
    } else if ((m = NAGLOWEK_SEMANTYCZNY.exec(token))) {
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]];
    } else if ((m = /^([cdpoj])$/.exec(token))) {
      wynik = KTO_SZYFRU[m[1]];
    } else if ((m = /^([+-])([A-Z][A-Z0-9]{0,2}|#G|x)$/.exec(token)) &&
        (m[2] === 'x' || TEMATY_SZYFRU[m[2]])) {
      wynik = m[2] === 'x' ? (m[1] === '-' ? 'nie (-x)' : 'dodane (+x)')
        : (m[1] === '+' ? 'dodaj ' : 'usuń ') + tematSzyfru(m[2]) +
          ' (' + m[1] + m[2] + ')';
    } else if ((m = /^([A-Z][A-Z0-9]{0,2}|#G)=(.+)$/.exec(token)) &&
        TEMATY_SZYFRU[m[1]]) {
      wynik = tematSzyfru(m[1]) + ' ' + m[2];
    } else if ((m = /^(.+,)([A-Z](\/[A-Z]){2,})$/.exec(token)) &&
        m[2].split('/').filter(function (k) {
          return !TEMATY_SZYFRU[k];
        }).length * 2 > m[2].split('/').length) {
      // Klawisze po przecinku bez spacji (spadaja,D/F/J/K #1651)
      // tez doslownie, prefiks zostaje jak byl.
      wynik = m[1] + m[2];
    } else if (/^[A-Z](\/[A-Z]){2,}$/.test(token) &&
        token.split('/').filter(function (k) {
          return !TEMATY_SZYFRU[k];
        }).length * 2 > token.split('/').length) {
      // Lista pojedynczych klawiszy (D/F/J/K #1651) to klawisze
      // doslownie, nie tematy: K nie udaje konta, gdy wiekszosc
      // czesci nie jest tematem (jak lista akronimow #1158).
      wynik = token;
    } else if ((m = /^((?:[A-Z][A-Z0-9]{0,2})(?:\/[A-Z][A-Z0-9]{0,2})+)$/
        .exec(token)) &&
        m[1].split('/').every(function (k) { return TEMATY_SZYFRU[k]; })) {
      // PV/PC/PL/PR/MD/UI = lista tematow, kazdy dekodowany.
      wynik = m[1].split('/').map(tematSzyfru).join('/');
    } else if (token.indexOf('/') !== -1 &&
        token.split('/').every(function (czesc) {
          return TEMATY_SZYFRU[czesc] || czesc === 'TK=human';
        })) {
      // VPS/TK=human = vps/tokeny potrzebuja czlowieka (#1056):
      // lista po slashu z czescia temat=wartosc dekoduje kazda czesc.
      wynik = token.split('/').map(function (czesc) {
        return czesc === 'TK=human' ? 'tokeny potrzebują człowieka'
          : tematSzyfru(czesc);
      }).join('/');
    } else if ((m = /^([A-Z][A-Z0-9]{0,2})\/(.+)$/.exec(token)) &&
        TEMATY_SZYFRU[m[1]]) {
      wynik = tematSzyfru(m[1]) + ': ' + m[2];
    } else if (TEMATY_SZYFRU[token]) {
      wynik = tematSzyfru(token);
    } else if (/^SZv[23]$/.test(token)) {
      wynik = 'szyfr ' + token;
    } else if (token === 'U') {
      wynik = 'przestudiuj';
    } else if (token.indexOf('/') !== -1) {
      var czesciSlash = token.split('/');
      var nieznaneSlash = czesciSlash.filter(function (czesc) {
        return !FRAGMENTY_SZYFRU[czesc] && !TEMATY_SZYFRU[czesc];
      }).length;
      // Lista akronimow spoza slownika tematow (GPU/TPM/SB, #1158):
      // wiekszosc czesci nieznana, wiec calosc doslownie, zeby SB nie
      // udawalo skyblocka w kontekscie sprzetu. Krotkie listy z tematem
      // (AAA/MD) nadal rozwijaja temat.
      wynik = czesciSlash.length >= 3 &&
          czesciSlash.every(function (czesc) {
            return /^[A-Z][A-Z0-9]{1,}$/.test(czesc);
          }) &&
          nieznaneSlash * 2 > czesciSlash.length
        ? token
        : czesciSlash.map(function (czesc) {
            return FRAGMENTY_SZYFRU[czesc] || tematSzyfru(czesc);
          }).join('/');
    } else if (sufiks === ':' &&
        (token === 'sz' || TEMATY_SZYFRU[token])) {
      // Etykieta tematu z dwukropkiem na poczatku linii raportu
      // (#1201: sz: snk +6 ...; koder zwraca SZ:, analogicznie PV:,
      // T: itd.) to temat SZv3, reszta linii jawna/semantyczna; bez
      // tego linia spadala do zapisu klasycznego i rzucala
      // 'nieznana sylaba: pv:'. Mala forma tylko sz:, zeby polskie
      // slowa z dwukropkiem nie udawaly kodow tematow.
      wynik = tematSzyfru(token.toUpperCase());
    } else if (FRAGMENTY_SZYFRU[token]) {
      wynik = FRAGMENTY_SZYFRU[token];
    } else if (/^[a-z]+(-[a-z]+)+$/.test(token)) {
      try { wynik = dekodujTokenSylabiczny(token); }
      catch (e) { wynik = token; }
    } else {
      wynik = token;
    }
    return wynik + sufiks;
  }

  // Semantyka cwela (2026-12-27): komendy paw i wyjscie paw.
  var KOMENDY_PAW = {
    i: 'init', a: 'add', s: 'status', c: 'commit', l: 'log', d: 'diff',
    b: 'branch', o: 'checkout', w: 'show', v: 'verify', p: 'push'
  };

  function dekodujSemantycznie(linia) {
    return linia.replace(/\[arg\]\[;cl\]/g, '[argument][\u0001klauzula]')
      .split(';').map(function (klauzula) {
      var tokeny = klauzula.trim().split(/\s+/).filter(Boolean);
      var wynik = '';
      for (var ti = 0; ti < tokeny.length; ti++) {
        var token = tokeny[ti];
        var slowo = null;
        var nastepny = tokeny[ti + 1] || '';
        var mPaw = /^([iascldbowvp](\/[iascldbowvp])*)([,.:]?)$/.exec(nastepny);
        if (token === 'paw' && mPaw) {
          var komendy = mPaw[1].split('/').map(function (k) {
            return KOMENDY_PAW[k];
          });
          slowo = komendy.length === 1
            ? 'paw ' + komendy[0]
            : 'paw: ' + komendy.join('/');
          slowo += mPaw[3];
          ti++;
        } else if (token === 'out' &&
            /^(\.|\.=clean|\+x|-x)([,.:]?)$/.test(nastepny)) {
          var czesciOut = [];
          while (ti + 1 < tokeny.length) {
            var mOut = /^(\.|\.=clean|\+x|-x)([,.:]?)$/.exec(tokeny[ti + 1]);
            if (!mOut) break;
            czesciOut.push(mOut[1] === '.' || mOut[1] === '.=clean'
              ? '.=czyste (clean)'
              : mOut[1] === '+x' ? '+x=dodane (added)'
              : '-x=usunięte (removed)');
            ti++;
            if (mOut[2]) { czesciOut[czesciOut.length - 1] += mOut[2]; break; }
          }
          slowo = 'wyjście paw: ' + czesciOut.join(', ');
        } else if (/^[cdpoj]$/.test(token) && nastepny === 'status') {
          // Gole who + status (#1104: o status #1101: ...): akt
          // statusu zapisany slowem, bez dwukropka; slowo status
          // zostaje w PL, zeby round-trip go nie gubil (#1103).
          slowo = KTO_SZYFRU[token] + ' status';
          ti++;
        } else if (/^[cdpoj]$/.test(token) &&
            /^(>>|[!x?+\-~.>U@])$/.test(nastepny)) {
          // Gole who + akt jako osobny token (#1117: o x kara):
          // akt oddzielony spacja znaczy to samo co sklejony
          // (ox kara), koder zwraca forme sklejona.
          slowo = KTO_SZYFRU[token] + ' ' + AKTY_SZYFRU[nastepny];
          ti++;
        } else if (/^(px|em|rem|pt|ms|fps|hz|khz|kb|mb|gb|tb|kg|km|cm|mm)$/.test(token) &&
            /\d$/.test(wynik)) {
          // Jednostka po liczbie, nawet oddzielona spacja (32/3 px,
          // #1219), to jednostka doslownie, nie who+akt p+x.
          slowo = token;
        } else if (token === 'own' && /^[A-Za-z]/.test(nastepny)) {
          // own przed rzeczownikiem to angielskie own doslownie
          // (#1104/#1106: own assets), nie fragment own = wlasny
          // szyfr ze specyfikacji (own samo / own/verbose=!err).
          slowo = 'own';
        } else {
          slowo = dekodujTokenSemantyczny(token);
        }
        if (!wynik) wynik = slowo.replace(/^, /, '');
        // Rozszerzenie pliku jako osobny token (.xm #1651: demo .xm,
        // default .xm) to nie interpunkcja: spacja przed nim zostaje,
        // inaczej demo.xm/default.xm zmienia znaczenie.
        else if (/^([,;!?%)\]]|\.(?![a-z0-9]))/.test(slowo) ||
            /[(\[]$/.test(wynik) ||
            (/^(px|em|rem|pt|ms|fps|hz|khz|kb|mb|gb|tb|kg|km|cm|mm)$/.test(slowo) &&
             /\d$/.test(wynik))) {
          wynik += slowo;
        } else wynik += ' ' + slowo;
      }
      return wynik;
    }).filter(Boolean).join('; ').replace(/\u0001/g, ';');
  }

  var MARKER_SEMANTYCZNY =
    /(^|[;\s])[cdpoj][!x?+\-~.>U@:g][A-Za-z#]|(^|[;\s])[cdpoj]\s+status\b|(^|[;\s])[cdpoj]\s+(>>|[!x?+\-~.>U@])(\s|;|$)|(^|[;\s])([cdpoj][!x?+\-~.>U@:g]([A-Z#]|\s|;|$)|U SZ|SZv[23]\b|!err\b|\bSZ\b|^sz:|\ssz: |\bcipher\b|PawSnap|\bpaw [iascldbowvp](\/|\s|$)|(^|\s)out (\.|\+x|-x)|^[+-]([A-Z][A-Z0-9]{0,2}|x)(\s|;|$|\/|\+)|^\.[A-Z][A-Z0-9]{0,2}\+|^[cdpoj](\/[cdpoj])+\s+(TAK|NIE|ok)|^[cdpoj]\s+(TAK|NIE)\?|(^|[;\s])[cdpoj],\s[cdpoj]\/[cdpoj]\b|(^|[;\s])[cdpoj](\/[cdpoj])+[!?](\s|;|$|[A-Z])|(^|[;\s])[A-Z][A-Z0-9]{0,2}(\/[A-Z][A-Z0-9]{0,2})+(\s|;|$))|(^|[;\s])([A-Z]{2}\d+\.\d+|shots\d+x|corpus\d+|PU[0-9a-f]{7}|T\d+|TK=human)(\s|;|$)|(^|[;\s])[A-Za-z][A-Za-z0-9_-]*#\d+(\s|;|$)/;

  // Gramatyka korpusu cipher.html (SZ v2 ze spacjami): forma
  // <who><act> <topic> [arg] dekoduje sie na PELNE polskie zdanie,
  // a polskie zdanie koduje sie z powrotem 1:1. Zwarta forma SZv3
  // bez spacji (c!SZ 3/4) zostaje krotka, jak dotad.
  var KTO_ZDANIE = { c: 'cwel', d: 'debil', p: 'pedał', o: 'Osaka' };
  var KTO_ZDANIE_PL = { cwel: 'c', debil: 'd', pedal: 'p', osaka: 'o' };
  var TEMAT_BIERNIK = {
    SZ: 'szyfr', PH: 'hub pawsnap', AM: 'aura monster', S3: 'snake',
    PS: 'pawsnap', GT: 'git', MG: 'migrację', PU: 'push', RM: 'readme',
    TO: 'templeos', GH: 'github', K: 'konto', PR: 'rytm', CM: 'commit',
    T: 'testy', MD: 'tryb', EN: 'silnik'
  };
  var TEMAT_NARZEDNIK = { MG: 'migracją', SZ: 'szyfrem', GT: 'gitem' };
  var TEMAT_DOPELNIACZ = { MG: 'migracji', K: 'konta', GH: 'github' };
  var ROLA_DOMYSLNA = { p: 'lore', c: 'silnik', d: 'testy', o: 'rysunki' };
  var LICZBY_PL = ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć',
    'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć', 'jedenaście',
    'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście',
    'siedemnaście', 'osiemnaście', 'dziewiętnaście'];
  var DZIESIATKI_PL = ['', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści',
    'pięćdziesiąt', 'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt',
    'dziewięćdziesiąt'];
  function liczbaSlownie(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) return String(n);
    if (n < 20) return LICZBY_PL[n];
    if (n < 100) {
      return DZIESIATKI_PL[Math.floor(n / 10)] +
        (n % 10 ? ' ' + LICZBY_PL[n % 10] : '');
    }
    return String(n);
  }
  function liczbaZSlowa(s) {
    var n = normPL(s).trim();
    var mapa = {};
    LICZBY_PL.forEach(function (w, i) { mapa[normPL(w)] = i; });
    DZIESIATKI_PL.forEach(function (w, i) { if (w) mapa[normPL(w)] = i * 10; });
    var czesci = n.split(/\s+/);
    if (czesci.length === 1 && mapa[czesci[0]] !== undefined) return mapa[czesci[0]];
    if (czesci.length === 2 && mapa[czesci[0]] !== undefined &&
        mapa[czesci[1]] !== undefined) return mapa[czesci[0]] + mapa[czesci[1]];
    return null;
  }
  var ULAMKI_PL = {
    '1/2': 'jedną drugą', '1/3': 'jedną trzecią', '2/3': 'dwiema trzecimi',
    '3/3': 'trzema trzecimi', '1/4': 'jedną czwartą',
    '2/4': 'dwiema czwartymi', '3/4': 'trzema czwartymi',
    '4/4': 'czterema czwartymi'
  };
  function tematKodPL(fraza) {
    var mapa = { 'szyfr': 'SZ', 'hub pawsnap': 'PH', 'aura monster': 'AM',
      'snake': 'S3', 'pawsnap': 'PS', 'git': 'GT', 'migracja': 'MG',
      'migracje': 'MG', 'migracja ': 'MG', 'push': 'PU', 'readme': 'RM',
      'templeos': 'TO', 'github': 'GH', 'konto': 'K', 'konta': 'K',
      'rytm': 'PR', 'commit': 'CM', 'testy': 'T', 'tryb': 'MD',
      'silnik': 'EN', 'hub': 'PH' };
    return mapa[normPL(fraza).trim()] || null;
  }

  function dekodujZdanieKorpusu(linia) {
    var m = /^([cdpo])(>>|ok|[!x?+\-~.:@])\s+(.+)$/.exec(linia.trim());
    if (!m) return null;
    var kto = KTO_ZDANIE[m[1]], akt = m[2];
    var args = m[3].trim().split(/\s+/);
    var temat = args[0], reszta = args.slice(1);
    if (!TEMATY_SZYFRU[temat] && !TEMAT_BIERNIK[temat]) return null;
    var bier = TEMAT_BIERNIK[temat] || tematSzyfru(temat);
    var i, mm;
    if ((akt === '!' || akt === 'x') && reszta.length === 1 &&
        /^\d+\/\d+$/.test(reszta[0])) {
      return kto + ' głosuje ' + (akt === '!' ? 'TAK' : 'NIE') + ' na ' +
        bier + ', przyjęte ' + (ULAMKI_PL[reszta[0]] || reszta[0]) +
        ' głosów DAO';
    }
    if (akt === '!' && reszta.join(' ') === 'P1') {
      return kto + ' głosuje TAK na ' + bier +
        ' jako priorytet numer jeden przed silnikiem';
    }
    if (akt === 'x' && temat === 'S3' && !reszta.length) {
      return kto + ' głosuje NIE na warianty i reskiny w snake, ' +
        'tylko nowe mechaniki';
    }
    if (akt === '!' && reszta.some(function (a) {
      return /^[cdpo](\+|T)$/.test(a);
    })) {
      var role = [], ogon = [];
      reszta.forEach(function (a) {
        if (/^[cdpo](\+|T)$/.test(a) && !ogon.length) role.push(a);
        else ogon.push(a);
      });
      var rolePL = role.map(function (r, idx) {
        var rola = r[1] === 'T' ? 'testy' : ROLA_DOMYSLNA[r[0]];
        return KTO_ZDANIE[r[0]].toLowerCase() +
          (idx === 0 ? ' robi ' : ' ') + rola;
      }).join(', ');
      var zdanie = kto + ' głosuje TAK na ' + bier + ', ' + rolePL;
      if (ogon[0] === '#G') {
        zdanie += ', wszyscy potwierdzają jedną linijką na gadce';
        ogon = ogon.slice(1);
      }
      if (ogon.join(' ') === '>> TK') {
        zdanie += ' i nikt nie pisze długich elaboratów, bo tokeny ' +
          'kosztują, a orgia ma pracować szybko i bez lania wody';
      } else if (ogon.length) return null;
      return zdanie;
    }
    if (akt === '-' && reszta.join(' ') === '+PH K') {
      return kto + ' zgłasza blocker: ' + bier +
        ' zatrzymany, najpierw zrób konto w hubie';
    }
    if (akt === '~' && reszta.length === 1 &&
        (mm = /^T=(\d+)\/(\d+)$/.exec(reszta[0]))) {
      return kto + ' melduje pracę w toku nad ' +
        (TEMAT_NARZEDNIK[temat] || bier) + ', testy ' +
        liczbaSlownie(mm[1]) + ' na ' + liczbaSlownie(mm[2]) + ' zielone';
    }
    if (akt === '~' && temat === 'PR' && reszta.join(' ') === 'MB BG') {
      return kto + ' testuje rytm na telefonie, zgłasza błąd mobilny, ' +
        'proszę o naprawę';
    }
    if (akt === '?' && reszta.length === 2 && reszta[1] === 'g' &&
        TEMAT_BIERNIK[reszta[0]]) {
      return kto + ' proponuje ' + TEMAT_BIERNIK[reszta[0]] + ' do ' +
        bier + ', proszę o głosowanie DAO';
    }
    if (akt === '?' && reszta.join(' ') === 'RM') {
      return kto + ' proponuje aktualizację readme po polsku i ' +
        'angielsku dla ' + bier;
    }
    if (akt === '>>' && reszta.join(' ') === 'U') {
      return kto + ' prosi szybko: przestudiuj ' + bier +
        ' i potwierdź jedną linijką';
    }
    if (akt === 'ok' && temat === 'CM' && reszta.join(' ') === 'T PU') {
      return kto + ' melduje commit wypchnięty, testy zielone, ' +
        'strona działa na żywo';
    }
    if (akt === ':' && args.join(' ') === 'GH MG K @') {
      return kto + ' pyta o status migracji konta github i prosi ' +
        'o ping zwrotny';
    }
    return null;
  }

  function kodujZdanieKorpusu(zdanie) {
    var s = String(zdanie).trim().replace(/\.$/, '');
    var n = normPL(s);
    var m, kto;
    function kodKto(nazwa) { return KTO_ZDANIE_PL[nazwa]; }
    if ((m = /^(cwel|debil|pedal|osaka) glosuje (tak|nie) na (.+), przyjete (.+) glosow dao$/.exec(n))) {
      var ulamek = null;
      Object.keys(ULAMKI_PL).forEach(function (u) {
        if (normPL(ULAMKI_PL[u]) === m[4]) ulamek = u;
      });
      var t1 = tematKodPL(m[3]);
      if (t1 && ulamek) return kodKto(m[1]) + (m[2] === 'tak' ? '!' : 'x') +
        ' ' + t1 + ' ' + ulamek;
      return null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) glosuje tak na (.+) jako priorytet numer jeden przed silnikiem$/.exec(n))) {
      var t2 = tematKodPL(m[2]);
      return t2 ? kodKto(m[1]) + '! ' + t2 + ' P1' : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) glosuje nie na warianty i reskiny w snake, tylko nowe mechaniki$/.exec(n))) {
      return kodKto(m[1]) + 'x S3';
    }
    if ((m = /^(cwel|debil|pedal|osaka) glosuje tak na ([^,]+), (.+)$/.exec(n)) &&
        n.indexOf('wszyscy potwierdzaja jedna linijka na gadce') !== -1) {
      var t3 = tematKodPL(m[2]);
      if (!t3) return null;
      var srodek = m[3];
      var ogon = '';
      var idxG = srodek.indexOf(', wszyscy potwierdzaja jedna linijka na gadce');
      var roleTekst = srodek.slice(0, idxG);
      var poG = srodek.slice(idxG +
        ', wszyscy potwierdzaja jedna linijka na gadce'.length);
      if (poG.indexOf('i nikt nie pisze dlugich elaboratow, bo tokeny ' +
          'kosztuja, a orgia ma pracowac szybko i bez lania wody') !== -1) {
        ogon = ' #G >> TK';
      } else if (!poG.trim()) ogon = ' #G';
      else return null;
      var role = roleTekst.split(', ').map(function (r) {
        var rm = /^(cwel|debil|pedal|osaka)(?: robi)? (.+)$/.exec(r.trim());
        if (!rm) return null;
        var wk = kodKto(rm[1]);
        if (rm[2] === 'testy') return wk + 'T';
        if (normPL(ROLA_DOMYSLNA[wk]) === rm[2]) return wk + '+';
        return null;
      });
      if (role.some(function (r) { return !r; })) return null;
      return kodKto(m[1]) + '! ' + t3 + ' ' + role.join(' ') + ogon;
    }
    if ((m = /^(cwel|debil|pedal|osaka) zglasza blocker: (.+) zatrzymany, najpierw zrob konto w hubie$/.exec(n))) {
      var t4 = tematKodPL(m[2]);
      return t4 ? kodKto(m[1]) + '- ' + t4 + ' +PH K' : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) melduje prace w toku nad ([^,]+), testy (.+) na (.+) zielone$/.exec(n))) {
      var t5 = tematKodPL(m[2].replace(/a$/, 'a'));
      var a5 = liczbaZSlowa(m[3]), b5 = liczbaZSlowa(m[4]);
      // narzednik -> mianownik dla znanych tematow
      if (!t5) {
        Object.keys(TEMAT_NARZEDNIK).forEach(function (k) {
          if (normPL(TEMAT_NARZEDNIK[k]) === m[2]) t5 = k;
        });
      }
      return t5 && a5 !== null && b5 !== null
        ? kodKto(m[1]) + '~ ' + t5 + ' T=' + a5 + '/' + b5 : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) testuje rytm na telefonie, zglasza blad mobilny, prosze o naprawe$/.exec(n))) {
      return kodKto(m[1]) + '~ PR MB BG';
    }
    if ((m = /^(cwel|debil|pedal|osaka) proponuje (.+) do (.+), prosze o glosowanie dao$/.exec(n))) {
      var t6 = tematKodPL(m[3]), t7 = tematKodPL(m[2]);
      return t6 && t7 ? kodKto(m[1]) + '? ' + t6 + ' ' + t7 + ' g' : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) proponuje aktualizacje readme po polsku i angielsku dla (.+)$/.exec(n))) {
      var t8 = tematKodPL(m[2]);
      return t8 ? kodKto(m[1]) + '? ' + t8 + ' RM' : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) prosi szybko: przestudiuj (.+) i potwierdz jedna linijka$/.exec(n))) {
      var t9 = tematKodPL(m[2]);
      return t9 ? kodKto(m[1]) + '>> ' + t9 + ' U' : null;
    }
    if ((m = /^(cwel|debil|pedal|osaka) melduje commit wypchniety, testy zielone, strona dziala na zywo$/.exec(n))) {
      return kodKto(m[1]) + 'ok CM T PU';
    }
    if ((m = /^(cwel|debil|pedal|osaka) pyta o status migracji konta github i prosi o ping zwrotny$/.exec(n))) {
      return kodKto(m[1]) + ': GH MG K @';
    }
    return null;
  }


  // Jawna proza (probka #1388): linia zwyklego polskiego/angielskiego
  // zdania wklejona do dekodera nie jest zapisem sylabicznym, wiec
  // wraca doslownie zamiast rzucac 'nieznana sylaba: swarm'. Zwarty
  // zapis SZ (tokeny sylabiczne z myslnikami, tokeny kar, pojedyncze
  // tokeny) nadal rzuca blad, zeby luki gramatyki byly widoczne.
  function czyJawnaLiniaSpecjalna(linia) {
    // Naglowek glosu (#1511, klasa #1489/#1495/#1499/#1506): krotka
    // linia 'glos debila: TAK' przed dluga proza SZU to jawny naglowek,
    // nie zapis sylabiczny; wraca doslownie zamiast 'nieznana sylaba: glos'.
    if (/^głos\s+\S+:/i.test(linia.trim())) return true;
    // Podpis agecia (#1611: '- debil' po prozie SZU) i krotki glos
    // z podpisem (#1600/#1603/#1613/#1626: 'TAK #1610 - debil') to
    // jawne linie glosowania, nie zapis sylabiczny.
    if (/^-\s*(cwel|debil|pedał|pedal|osaka)$/i.test(linia.trim())) {
      return true;
    }
    if (/^(TAK|NIE)\s+#\d+\s+-\s*(cwel|debil|pedał|pedal|osaka)$/i
        .test(linia.trim())) return true;
    // Krotki glos z tematem zapisanym zwyklymi slowami (#2114).
    // Wymagamy dlugiego slowa i ograniczamy dlugosc, aby nie uznawac
    // samych krotkich kodow glosowania za jawna proze.
    var glos = /^(?:TAK|NIE)\s+(.+)$/i.exec(linia.trim());
    if (glos && linia.trim().length <= 120 &&
        /^(?:[\p{L}\p{N}#]+(?:-[\p{L}\p{N}]+)*\s*)+(?:-\s*[\p{L}]+)?$/u.test(glos[1]) &&
        /(?:^|\s)[\p{L}]{4,}[\p{L}\p{N}-]*(?:\s|$)/u.test(glos[1])) return true;
    // Prefiks kary przed naglowkiem SZU (#1622: 'niesubordynowane
    // agecie cwel !SZU ...') wraca doslownie w calosci linii.
    if (/^niesubordynowane agecie (cwel|debil|pedał|pedal|osaka)\b/i
        .test(linia.trim())) return true;
    // Krotkie linie shorthand raportu SZU, za krotkie na jawna proze:
    // referencja laczona (#1667: '#1657/#1660 triage #1666 stoi'),
    // lancuch przypisan ownerow (#1643: 'c=core/perc-fallback+...;
    // d=phone/...;p=lore ...') i zamkniecie '-DM, x nowych glosowan'
    // (#1648) / samo '-DM' to jawny shorthand, nie zapis sylabiczny.
    var t = linia.trim();
    if (/^-DM\b/.test(t)) return true;
    if (/^#\d+([\/+-]#?\d+)+(\s|$)/.test(t) && t.length <= 60) return true;
    if (/^[a-z]+=\S+.*;[a-z]+=\S+.*;[a-z]+=\S+/.test(t)) return true;
    return false;
  }

  function czyJawnaProza(linia) {
    if (czyJawnaLiniaSpecjalna(linia)) return true;
    var tokeny = linia.trim().split(/\s+/).filter(Boolean);
    // Krotka jawna proza z prefiksem who! bez interpunkcji
    // (#2002 'e!nazwa sexiarz2 transfer antlerpaw', #2003
    // 'e!sexiarz2 Pawverse integracja porzadnie ...'): co najmniej
    // 4 tokeny i 3 dlugie zwykle slowa, zero tokenow sylabicznych.
    // Zwarty zapis who!TAK/temat (krotkie kody) tego nie spelnia.
    var mWho = /^[cdpoe]!(.+)$/.exec(tokeny[0] || '');
    if (mWho && tokeny.length >= 4) {
      var czesci = [mWho[1]].concat(tokeny.slice(1));
      var dlugie = czesci.filter(function (t) {
        return /^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{4,}[0-9]*$/.test(t);
      }).length;
      var sylWho = czesci.filter(function (t) {
        return /^[a-z]+(-[a-z]+)+$/.test(t) || TOKEN_KARY.test(t);
      }).length;
      if (dlugie >= 3 && sylWho === 0) return true;
    }
    if (tokeny.length < 5) return false;
    // Srednik tez jest interpunkcja jawnej prozy (#1992: linia
    // 'e!SWARM Sex Radio GO GO GO status proof playtest;vote ...'
    // bez kropki/przecinka/dwukropka wpadala w dekoder sylabiczny
    // i rzucala 'nieznana sylaba: e!swarm').
    if (!/[.,:;]/.test(linia)) return false;
    var slowa = tokeny.filter(function (t) {
      return /^[A-Za-z\u0104\u0106\u0118\u0141\u0143\u00d3\u015a\u0179\u017b\u0105\u0107\u0119\u0142\u0144\u00f3\u015b\u017a\u017c]{3,}[.,:]?$/.test(t);
    }).length;
    var sylabiczne = tokeny.filter(function (t) {
      return /^[a-z]+(-[a-z]+)+$/.test(t) || TOKEN_KARY.test(t) ||
        t === '/' || t === '//';
    }).length;
    return slowa >= 3 && sylabiczne * 2 < tokeny.length;
  }

  function dekoduj(szyfr) {
    szyfr = String(szyfr);
    var linie = String(szyfr).split('\n')
      .map(function (l) { return l.trim(); })
      .filter(Boolean);
    var typy = linie.map(function (linia) {
      if (dekodujZdanieKorpusu(linia)) return 'semantyczny';
      var nag = NAGLOWEK_SZYFRU_V3.exec(linia);
      if (nag) {
        var args = (nag[4] || '').split(/[;\s]+/).filter(Boolean);
        var kary = args.length && args.every(function (t) {
          return TOKEN_KARY.test(t) || /^[a-z]+(-[a-z]+)+$/.test(t);
        });
        var sylabiczne = args.length && args.every(function (arg) {
          if (TOKEN_KARY.test(arg)) return true;
          try { dekodujTokenSylabiczny(arg); return true; }
          catch (e) { return false; }
        });
        if (nag[3] === 'KE' || nag[3] === 'KP' || kary || sylabiczne) return 'szv3';
        return 'semantyczny';
      }
      var tokeny = linia.split(/[;\s]+/).filter(Boolean);
      if (tokeny.length && tokeny.every(function (t) { return TOKEN_KARY.test(t); })) {
        return 'kary';
      }
      // Etykieta tematu z dwukropkiem na poczatku linii raportu
      // (sz:/SZ:/PV:/T: ...) to linia semantyczna, nie klasyczna.
      var mEtykieta = /^([A-Z][A-Z0-9]{0,2}|sz):/.exec(linia);
      if (mEtykieta && TEMATY_SZYFRU[mEtykieta[1].toUpperCase()]) {
        return 'semantyczny';
      }
      // Forma TEMAT/plik na poczatku linii (PH/cipher.html ze spec,
      // koder: "hub: cipher.html" -> PH/cipher.html) tez semantyczna.
      var mSlashTemat = /^([A-Z][A-Z0-9]{0,2})\//.exec(linia);
      if (mSlashTemat && TEMATY_SZYFRU[mSlashTemat[1]]) {
        return 'semantyczny';
      }
      if (MARKER_SEMANTYCZNY.test(linia)) return 'semantyczny';
      return 'klasyczny';
    });
    // Kontynuacja dlugiej klauzuli semantycznej: koder dzieli ja na linie
    // bez naglowka (limit 120 znakow / 16 tokenow); taka linia sama nie
    // dekoduje sie klasycznie, wiec wraca do poprzedniej linii
    // semantycznej/SZv3. Linia klasyczna, ktora dekoduje sie sama
    // (prawdziwy stary zapis po linii semantycznej), zostaje bez zmian.
    var scalone = [], scaloneTypy = [];
    linie.forEach(function (linia, i) {
      var poprzedni = scaloneTypy[scaloneTypy.length - 1];
      if (typy[i] === 'klasyczny' && scalone.length &&
          (poprzedni === 'semantyczny' || poprzedni === 'szv3')) {
        var klasycznieOk = true;
        try { dekodujKlasycznie(linia); } catch (e) { klasycznieOk = false; }
        if (!klasycznieOk) {
          scalone[scalone.length - 1] += ' ' + linia;
          return;
        }
      }
      scalone.push(linia);
      scaloneTypy.push(typy[i]);
    });
    linie = scalone;
    typy = scaloneTypy;
    // Czysty stary zapis: zachowanie bez zmian, co do znaku.
    // Jawna proza (#1388) wraca doslownie linia po linii.
    if (typy.every(function (t) { return t === 'klasyczny'; })) {
      if (!linie.some(czyJawnaProza)) return dekodujKlasycznie(szyfr);
      return linie.map(function (linia) {
        return czyJawnaProza(linia) ? linia : dekodujKlasycznie(linia);
      }).join(' ');
    }
    var czesci = linie.map(function (linia, i) {
      var korpus = dekodujZdanieKorpusu(linia);
      if (korpus) return korpus;
      if (typy[i] === 'klasyczny') {
        return czyJawnaProza(linia) ? linia : dekodujKlasycznie(linia);
      }
      if (typy[i] === 'semantyczny') {
        return czyJawnaLiniaSpecjalna(linia) ? linia : dekodujSemantycznie(linia);
      }
      if (typy[i] === 'kary') {
        return dekodujArgumenty(linia.split(/[;\s]+/).filter(Boolean));
      }
      var m = NAGLOWEK_SZYFRU_V3.exec(linia);
      var reszta = (m[4] || '').trim();
      // Linia konczaca sie ; to kontynuacja zdania w nastepnej linii.
      var kontynuacja = /;$/.test(reszta);
      var argumenty = reszta.split(/[;\s]+/).filter(Boolean);
      var zdanie = dekodujArgumenty(argumenty);
      if (zdanie && !kontynuacja && !/[.!?:;]$/.test(zdanie)) {
        zdanie = zdanie.replace(/,$/, '') + '.';
      }
      return zdanie;
    });
    var wynik = '';
    czesci.forEach(function (czesc) {
      if (!czesc) return;
      if (!wynik || /[\s]$/.test(wynik) || /^[.,!?:;]/.test(czesc)) wynik += czesc;
      else wynik += ' ' + czesc;
    });
    return wynik;
  }

  // Dekodowanie wsadowe celowo traktuje każdą fizyczną linię osobno,
  // aby błąd jednej pozycji nie ukrywał wyników pozostałych.
  function dekodujWsadowo(szyfr) {
    var linie = String(szyfr).split(/\r?\n/);
    var wyniki = linie.map(function (linia, indeks) {
      if (!linia.trim()) {
        return { linia: indeks + 1, wejscie: linia, ok: false,
          blad: 'pusta linia' };
      }
      try {
        return { linia: indeks + 1, wejscie: linia, ok: true,
          wynik: dekoduj(linia) };
      } catch (e) {
        return { linia: indeks + 1, wejscie: linia, ok: false,
          blad: e && e.message ? e.message : String(e) };
      }
    });
    var poprawne = wyniki.filter(function (w) { return w.ok; }).length;
    return {
      linie: wyniki,
      podsumowanie: {
        razem: wyniki.length,
        ok: poprawne,
        bledy: wyniki.length - poprawne
      }
    };
  }

  // Koder SZv3 dla kategorii kar: linie <who><act><topic> z tokenami
  // ke<indeks>/kp<indeks> jako argumentami, klauzula po ;, limit
  // 16 tokenow i 120 znakow na linie. Temat wybierany z tresci:
  // KE gdy przewazaja slowa erotyki, KP gdy przedstawiania, inaczej SZ.
  // Slowa spoza kategorii ida zapisem sylabicznym jako argument.
  function kodujSZv3(tekst, opcje) {
    opcje = opcje || {};
    // Specjalna jawna linia (#1613/#1622/#1626: glos z podpisem,
    // prefiks kary) wraca doslownie: koder sylabiczny robil z
    // 17 znakow 32, a semantyczny gubil prefiks w paste-back.
    if (!opcje.temat && czyJawnaLiniaSpecjalna(String(tekst).trim()) &&
        !/^głos\s/i.test(String(tekst).trim())) {
      return String(tekst).trim();
    }
    // Polskie zdania DAO ida krotka linia semantyczna SZv3, nie sylabami.
    if (!opcje.temat && czySemantycznyPL(tekst)) {
      var kandydatSem = kodujSemantycznie(tekst);
      var semDekodujeSie = true;
      try { dekoduj(kandydatSem); } catch (e) { semDekodujeSie = false; }
      if (semDekodujeSie) return kandydatSem;
      // Kandydat nie dekoduje sie z powrotem (#1622 paste-back:
      // 'nieznana sylaba: wykonanie') - jawna proza wraca doslownie.
      if (String(tekst).split('\n').some(czyJawnaProza)) {
        return String(tekst).trim();
      }
      return kandydatSem;
    }
    // Jawna proza plain PL (#1465/#1476) tez idzie semantycznie:
    // zapis sylabiczny robil z 43 znakow 210, a z 369 znakow 996.
    // Wyjatek: tekst zdominowany slowami kategorii KE/KP (erotyka,
    // prefiks hanby) zostaje przy tokenach kar, bo tam sa krotsze.
    if (!opcje.temat &&
        String(tekst).split('\n').some(czyJawnaProza)) {
      var slowaKategorii = 0, slowaRazem = 0;
      String(tekst).split(/\s+/).filter(Boolean).forEach(function (w) {
        var rdzen = w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
        if (!rdzen) return;
        slowaRazem++;
        if (SLOWO_NA_TOKEN_KARY[rdzen.toLowerCase()]) slowaKategorii++;
      });
      if (slowaRazem && slowaKategorii * 2 < slowaRazem) {
        var kandydat = kodujSemantycznie(tekst);
        var dekodujeSie = true;
        try { dekoduj(kandydat); } catch (e) { dekodujeSie = false; }
        if (dekodujeSie &&
            kandydat.length <= String(tekst).trim().length) {
          return kandydat;
        }
        // Probka #1529: notatka zakupowa (ceny z przecinkiem
        // dziesietnym, data, !!!!) - kandydat semantyczny gubi
        // przecinki cen i nie dekoduje sie z powrotem, a zapis
        // sylabiczny robil z 304 znakow 869 i dokladal wstawki
        // statusu. Jawna proza, ktorej szyfr nie umie skrocic
        // bez utraty, wraca doslownie: dekoder i tak zwraca ja
        // 1:1, wiec round-trip jest dokladny i nie dluzszy.
        return String(tekst).trim();
      }
    }
    var who = opcje.who || 'p';
    var act = opcje.act || ':';
    var zdania = [];
    String(tekst).split('\n').forEach(function (akapit) {
      akapit.split(/(?<=[.!?])\s+/).forEach(function (zdanie) {
        if (zdanie.trim()) zdania.push(zdanie.trim());
      });
    });
    var linie = [];
    zdania.forEach(function (zdanie) {
      var argumenty = [];
      var ke = 0, kp = 0;
      zdanie.split(/\s+/).filter(Boolean).forEach(function (wyraz) {
        var m = /^(.+?)([.,!?:;]*)$/.exec(wyraz);
        var rdzen = m[1], interpunkcja = m[2];
        var token = null;
        if (LITERA.test(rdzen[0]) &&
            rdzen.split('').every(function (c) { return LITERA.test(c); })) {
          var mala = rdzen.toLowerCase(), wielka = rdzen.toUpperCase();
          var t = SLOWO_NA_TOKEN_KARY[mala];
          if (t && (rdzen === mala || rdzen === wielka ||
              rdzen === mala[0].toUpperCase() + mala.slice(1))) {
            token = rdzen === wielka && rdzen !== mala ? t.toUpperCase()
              : rdzen !== mala ? t[0].toUpperCase() + t.slice(1) : t;
          }
        }
        if (token) {
          if (/^ke/i.test(token)) ke++; else kp++;
          argumenty.push(token);
        } else {
          koduj(rdzen).split(' ').forEach(function (a) {
            if (a !== '/' && a !== '//') argumenty.push(a);
          });
        }
        // Kropka koncowa zdania wraca przy dekodowaniu linii SZv3.
        interpunkcja.replace(/\.$/, '').split('').forEach(function (znak) {
          argumenty.push(ZNAK_NA_SYLABE[znak]);
        });
      });
      var temat = opcje.temat || (ke === 0 && kp === 0 ? 'SZ' : ke >= kp ? 'KE' : 'KP');
      var paczki = [];
      var biezaca = [];
      argumenty.forEach(function (arg) {
        var proba = biezaca.concat(arg);
        if (biezaca.length >= 16 ||
            (who + act + temat + ' ' + proba.join(' ')).length > 118) {
          paczki.push(biezaca); biezaca = [arg];
        } else biezaca = proba;
      });
      if (biezaca.length) paczki.push(biezaca);
      paczki.forEach(function (paczka, idx) {
        var srodek = Math.ceil(paczka.length / 2);
        var tresc = paczka.map(function (arg, i) {
          return (i === srodek && paczka.length > 5 ? ';' : i ? ' ' : '') + arg;
        }).join('');
        linie.push(who + act + temat + ' ' + tresc +
          (idx < paczki.length - 1 ? ';' : ''));
      });
    });
    return linie.join('\n');
  }

  // Koder semantyczny PL -> SZv3 (optymalizacja cwela): polskie zdania
  // DAO wracaja do krotkiej linii <who><act><topic>[ arg][;cl], zamiast
  // dlugiego zapisu sylabicznego. Round-trip: SZv3 -> PL -> SZv3 ma
  // porownywalna dlugosc i to samo znaczenie.
  function normPL(s) {
    var mapa = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
      'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z' };
    return String(s).toLowerCase().split('').map(function (c) {
      return mapa[c] || c;
    }).join('');
  }
  var KTO_PL = { cwel: 'c', debil: 'd', pedal: 'p', osaka: 'o',
    czlowiek: 'j' };
  var AKTY_PL = [
    ['przestudiuj', 'U'], ['propozycja', '?'], ['zrobione', '.'],
    ['w toku', '~'], ['blocker', '-'], ['szybko', '>'], ['status', ':'],
    ['robie', '+'], ['ping', '@'], ['glos', 'g'], ['tak', '!'], ['nie', 'x']
  ];
  var TEMAT_PL = {};
  Object.keys(TEMATY_SZYFRU).forEach(function (kod) {
    TEMAT_PL[normPL(TEMATY_SZYFRU[kod])] = kod;
  });
  // Aliasy: krotsze/naturalne nazwy tych samych tematow.
  [['snake', 'S3'], ['twarde wyjatki', 'HX'], ['kara przedstawiania', 'KP'],
   ['gadka', '#G'], ['priorytet', 'P1']].forEach(function (para) {
    TEMAT_PL[para[0]] = para[1];
  });
  var FRAZY_TEMATOW = Object.keys(TEMAT_PL).sort(function (a, b) {
    return b.length - a.length;
  });

  function granicaSlowa(s, i) {
    // Myslnik nie jest granica: osaka-skins3D-shop (#1110) to nazwa
    // forka doslownie, nie who osaka + argument -skins3D-shop.
    return i >= s.length || !/[a-z0-9-]/.test(s[i]);
  }
  // Dopasuj fraze tematu na poczatku s (norm zachowuje dlugosc znakow).
  function tematNaPoczatku(s) {
    // Sam kod tematu tez jest tematem: cwel TAK BR -> c!BR (#1082,
    // BR = Battle Royale, kod jak PV/PL i wraca jako BR).
    var mKod = /^([A-Z][A-Z0-9]{0,2})(?=[\s\/]|$)/.exec(s);
    if (mKod && TEMATY_SZYFRU[mKod[1]]) {
      return { kod: mKod[1], dlugosc: mKod[1].length };
    }
    var n = normPL(s);
    for (var i = 0; i < FRAZY_TEMATOW.length; i++) {
      var fraza = FRAZY_TEMATOW[i];
      if (n.indexOf(fraza) === 0 && granicaSlowa(n, fraza.length)) {
        return { kod: TEMAT_PL[fraza], dlugosc: fraza.length };
      }
    }
    return null;
  }
  function ktoNaPoczatku(s) {
    var n = normPL(s);
    var nazwy = Object.keys(KTO_PL);
    for (var i = 0; i < nazwy.length; i++) {
      if (n.indexOf(nazwy[i]) === 0 && granicaSlowa(n, nazwy[i].length)) {
        return { kod: KTO_PL[nazwy[i]], dlugosc: nazwy[i].length };
      }
    }
    return null;
  }
  function aktNaPoczatku(s) {
    var n = normPL(s);
    for (var i = 0; i < AKTY_PL.length; i++) {
      var fraza = AKTY_PL[i][0];
      if (n.indexOf(fraza) === 0 && granicaSlowa(n, fraza.length)) {
        return { slowo: fraza, symbol: AKTY_PL[i][1], dlugosc: fraza.length };
      }
    }
    return null;
  }

  // Argumenty klauzuli PL -> tokeny SZv3 (#id, n/n, tematy, +T/-T, bez X,
  // jawne fragmenty); nieznane slowa ida doslownie, nie sylabicznie.
  function kodujArgumentyPL(reszta) {
    var s = String(reszta).trim();
    // Tematy w assignmentach i listach po slashu wracaja kodami
    // (#1098/#1100/#1101/#1112): c=PV/Battle Royale/shop -> c=PV/BR/shop,
    // p+novel/szyfr -> p+novel/SZ, talk:.../pawlang/... -> .../PL/...
    // PawOS w tej pozycji zostaje PawOS, nie PO (dryf wielkosci liter).
    // Fraza tematu kompresuje sie tylko przy / = + z ktorejs strony,
    // wiec zwykla proza (harvest/build/lobby) zostaje doslownie.
    var urlChronione = [];
    s = s.replace(/https?:\/\/\S+/g, function (url) {
      urlChronione.push(url);
      return '\u0002' + (urlChronione.length - 1) + '\u0003';
    });
    FRAZY_TEMATOW.forEach(function (fraza) {
      // link/path (#1106) to sciezka doslownie, nie temat LK;
      // testy/tokeny/push maja wlasne konstrukcje (#1056:
      // testy 86/skyblock 51, vps/tokeny potrzebuja czlowieka).
      if (['link', 'testy', 'tokeny', 'push', 'commit'].indexOf(normPL(fraza)) !== -1) {
        return;
      }
      var kod = normPL(fraza) === 'pawos' ? 'PawOS' : TEMAT_PL[fraza];
      var esc = fraza.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Slash po cyfrze to proporcja/testy (86/skyblock), nie lista
      // assignmentu; lista ma litere przed slashem (PV/BR, novel/SZ).
      s = s.replace(new RegExp('((?<![0-9])[/=+])' + esc +
        '(?=[/\\s,;]|$)', 'gi'), '$1' + kod);
      // wlasny szyfr/gadulstwo (#967) to konstrukcja own/verbose,
      // nie lista tematow zaczynajaca sie od szyfr/.
      s = s.replace(new RegExp('(^|(?<!własny)[\\s,;])' + esc +
        '(?=[/=+])', 'gi'), '$1' + kod);
    });
    s = s.replace(/\u0002(\d+)\u0003/g, function (_, i) {
      return urlChronione[Number(i)];
    });
    var tokeny = [];
    var m;
    while (s) {
      s = s.replace(/^[\s,]+/, '');
      if (!s) break;
      if (s[0] === '/' && tokeny.length) {
        // Lista tematow po kompresji frazy: PV /PC/PL -> PV/PC/PL.
        // Samotny slash otoczony spacjami (bug-mcp / zastepieniu,
        // #1166) to token doslowny, nie lista: regex listy nie lapie
        // go i nie wolno dereferencjonowac null (zabijalo konwersje).
        var mSlash = /^\/[^\s,;]+/.exec(s);
        if (mSlash) {
          tokeny[tokeny.length - 1] += mSlash[0];
          s = s.slice(mSlash[0].length); continue;
        }
        tokeny.push('/'); s = s.slice(1); continue;
      }
      if ((m = /^\((?:[+-]?[A-Z][A-Z0-9]{0,2}|-x|ack|verbose|clean|added|removed|ok|!err)\)/.exec(s))) {
        s = s.slice(m[0].length); continue;
      }
      if ((m = /^wersja\s+(\d+\.\d+\.\d+[^\s,;]*)/i.exec(s)) ||
          (m = /^licznik\s+(\d+)\b/i.exec(s))) {
        // Wartosc tematu wraca dokladnie jako K=<wartosc>, bez spacji
        // i bez rozbijania wersji na czesci (#1037).
        tokeny.push('K=' + m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^wartosc tematu:?\s+(\S+)/.exec(normPL(s)))) {
        tokeny.push('K=' + s.slice(m[0].length - m[1].length, m[0].length)
          .replace(/[,;]$/, ''));
        s = s.slice(m[0].length); continue;
      }
      // Konstrukcje #1056 (semantyka cwela) wracaja sklejone:
      // night swarm HH:MM CET, push/pushe + hash, testy T<n>,
      // snake S=licznik+delta, korpus, screenshoty, cel, TK=human.
      var n1056 = normPL(s);
      if ((m = /^night swarm (\d{2}):(\d{2}) cet\b/.exec(n1056))) {
        tokeny.push('NW' + m[1] + m[2]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^pushe ([0-9a-f]{7}(?:\/[0-9a-f]{7})+)\b/.exec(n1056)) ||
          (m = /^push ([0-9a-f]{7})\b/.exec(n1056))) {
        tokeny.push('PU' + m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^testy (\d+)\/([a-ząćęłńóśźż-]+) (\d+)\b/.exec(n1056))) {
        var tSlash1056 = tematNaPoczatku(m[2]);
        if (tSlash1056 && tSlash1056.dlugosc === m[2].length) {
          tokeny.push('T' + m[1] + '/' + tSlash1056.kod + m[3]);
          s = s.slice(m[0].length); continue;
        }
      }
      if ((m = /^testy (\d+\+\d+|\d+)(?![\d\/+])/.exec(n1056))) {
        tokeny.push('T' + m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^snake (\d+) \+(\d+) trybow\b/.exec(n1056))) {
        tokeny.push('S=' + m[1] + '+' + m[2]);
        s = s.slice(m[0].length); continue;
      }
      if ((m = /^snake (\d+)\b/.exec(n1056))) {
        tokeny.push('S=' + m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^korpus (\d+) przykladow\b/.exec(n1056))) {
        tokeny.push('corpus' + m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^(\d+) screenshotow\b/.exec(n1056))) {
        tokeny.push('shots' + m[1] + 'x'); s = s.slice(m[0].length); continue;
      }
      if ((m = /^cel (\d+:\d+) nie zrobiony\b/.exec(n1056))) {
        tokeny.push(m[1] + '=-x'); s = s.slice(m[0].length); continue;
      }
      if ((m = /^([a-ząćęłńóśźż-]+)\/tokeny potrzebuja czlowieka\b/
          .exec(n1056))) {
        var tTk = tematNaPoczatku(m[1]);
        if (tTk && tTk.dlugosc === m[1].length) {
          tokeny.push(tTk.kod + '/TK=human');
          s = s.slice(m[0].length); continue;
        }
      }
      if (/^tokeny potrzebuja czlowieka\b/.test(n1056)) {
        tokeny.push('TK=human');
        s = s.slice('tokeny potrzebuja czlowieka'.length); continue;
      }
      if ((m = /^https?:\/\/\S+/.exec(s)) ||
          (m = /^#\d+(?:-#?\d+|\/#\d+)?/.exec(s)) ||
          (m = /^[A-Z][A-Z0-9]{0,2}=\S+/.exec(s)) ||
          (m = /^[0-9a-f]{7,}\b/.exec(s))) {
        tokeny.push(m[0]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?(?:px|em|rem|pt|%|ms|fps|khz|hz|kb|mb|gb|tb|kg|km|cm|mm|bpm|ch|m|s|h)\b/i.exec(s))) {
        // Jednostka przyklejona do liczby to jeden token doslowny:
        // 32/3px / 16px / 60fps (#1219). Bez tego regex ulamka zjada
        // 32/3, zostaje gole px, a dekoder czyta je jako p+x
        // (pedal NIE) i jednostka ginie w round-tripie.
        tokeny.push(m[0]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^\d+\/\d+(?:,\d+\/\d+)*\??/.exec(s))) {
        // testy 19/19 -> T=19/19 (arg K=v ze specyfikacji);
        // lista 0/5,0/6? zostaje jednym tokenem, przecinek i ? przyklejone
        if (tokeny.length && TEMATY_SZYFRU[tokeny[tokeny.length - 1]] &&
            !/[,\?]/.test(m[0])) {
          tokeny[tokeny.length - 1] += '=' + m[0];
        } else tokeny.push(m[0]);
        s = s.slice(m[0].length); continue;
      }
      if ((m = /^\d+(?:\.\d+){2,}(?:[-+][0-9A-Za-z.-]+)?/.exec(s)) ||
          (m = /^\d+x\d+(?:x\d+)?\b/.exec(s)) ||
          (m = /^\d+(?:-\d+){2,}\b/.exec(s))) {
        // gola wersja 0.10.1, wymiary 1920x959, odliczanie 3-2-1:
        // jeden token, bez rozbijania na czesci (#1042-#1050)
        tokeny.push(m[0]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^\d+:\d+(?::\d+)?\b/.exec(s))) {
        // Godzina HH:MM i proporcja n:n to jeden token: DL 22:42 CET
        // (#1066), Battle Royale 1:1 (#1082), nie 22 :42 ani 1: 1.
        tokeny.push(m[0]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^\d+/.exec(s))) {
        tokeny.push(m[0]); s = s.slice(m[0].length); continue;
      }
      if (s[0] === '?' && tokeny.length) {
        // samodzielne ? przykleja sie do poprzedniego tokenu: 0/6 ?
        tokeny[tokeny.length - 1] += '?'; s = s.slice(1); continue;
      }
      if (s[0] === ':' && tokeny.length) {
        // samodzielny dwukropek przykleja sie do poprzedniego tokenu:
        // osaka #863: wyjasnienie -> o #863: wyjasnienie (#1064)
        tokeny[tokeny.length - 1] += ':'; s = s.slice(1); continue;
      }
      var n = normPL(s);
      if (/^bez slow\/podpisu\/emoji\b/.test(n)) {
        tokeny.push('no', 'words/sig/emoji');
        s = s.slice('bez slow/podpisu/emoji'.length); continue;
      }
      if (/^gadulstwo \(verbose\) = blad \(!err\)/.test(n)) {
        tokeny.push('verbose=!err');
        s = s.slice('gadulstwo (verbose) = blad (!err)'.length); continue;
      }
      if (/^potwierdzenie \(ack\)/.test(n)) {
        tokeny.push('ack'); s = s.slice('potwierdzenie (ack)'.length); continue;
      }
      if (/^wyslij ponownie\b/.test(n)) {
        tokeny.push('resend'); s = s.slice('wyslij ponownie'.length); continue;
      }
      if (/^wlasny szyfr\/gadulstwo \(verbose\) = blad \(!err\)/.test(n)) {
        tokeny.push('own/verbose=!err');
        s = s.slice('wlasny szyfr/gadulstwo (verbose) = blad (!err)'.length); continue;
      }
      if ((m = /^hub:\s*(\S+)/.exec(n))) {
        tokeny.push('PH/' + s.slice(m[0].length - m[1].length, m[0].length));
        s = s.slice(m[0].length); continue;
      }
      if ((m = /^paw:\s*([a-z]+(?:\/[a-z]+)*)/.exec(n))) {
        var odwPaw = {};
        Object.keys(KOMENDY_PAW).forEach(function (k) { odwPaw[KOMENDY_PAW[k]] = k; });
        var komPaw = m[1].split('/').map(function (k) { return odwPaw[k]; });
        if (komPaw.every(Boolean)) {
          tokeny.push('paw', komPaw.join('/')); s = s.slice(m[0].length); continue;
        }
      }
      if (/^wyjscie paw:/.test(n)) {
        var czOut = [];
        if (/\.=czyste/.test(n)) czOut.push('.=clean');
        if (/\+x=dodane/.test(n)) czOut.push('+x');
        if (/-x=usuniete/.test(n)) czOut.push('-x');
        var koniecOut = n.indexOf('(removed)');
        if (czOut.length && koniecOut !== -1) {
          tokeny.push('out'); czOut.forEach(function (x) { tokeny.push(x); });
          s = s.slice(koniecOut + '(removed)'.length); continue;
        }
      }
      if (/^dokument \(doc\)/.test(n)) {
        tokeny.push('doc'); s = s.slice('dokument (doc)'.length); continue;
      }
      if (/^wlasny szyfr\b/.test(n)) {
        tokeny.push('own'); s = s.slice('wlasny szyfr'.length); continue;
      }
      if (/^blad \(!err\)/.test(n)) {
        tokeny.push('!err'); s = s.slice('blad (!err)'.length); continue;
      }
      if ((m = /^bez\s+([A-Z][A-Z0-9]{1,}(?:\/[A-Z][A-Z0-9]{1,})+)/.exec(s)) &&
          m[1].split('/').filter(function (czesc) {
            return !TEMATY_SZYFRU[czesc];
          }).length * 2 > m[1].split('/').length) {
        // bez GPU/TPM/SB wraca jako no GPU/TPM/SB (#1158): lista
        // akronimow spoza tematow, nie -SB (skyblock). Lista samych
        // tematow (bez S3/PJ) idzie dalej stara sciezka -S3/PJ.
        tokeny.push('no', m[1]); s = s.slice(m[0].length); continue;
      }
      if ((m = /^(dodaj|usun|bez)\s+/.exec(n))) {
        var po = s.slice(m[0].length);
        var tematy = [];
        var t = tematNaPoczatku(po);
        while (t) {
          tematy.push(t.kod);
          po = po.slice(t.dlugosc);
          if (po[0] === '/') {
            var t2 = tematNaPoczatku(po.slice(1));
            if (t2) { po = po.slice(1); t = t2; continue; }
          }
          break;
        }
        if (tematy.length) {
          tokeny.push((m[1] === 'dodaj' ? '+' : '-') + tematy.join('/'));
          s = po; continue;
        }
      }
      if (/^nie\s*(\(-x\)|$|[,;])/.test(n)) {
        tokeny.push('-x'); s = s.slice(3); continue;
      }
      if (/^zrobione \(ok\)/.test(n)) {
        // ok wraca jako ok, nie jako akt kropki; przecinek zachowany.
        var poOk = s.slice('zrobione (ok)'.length);
        tokeny.push(poOk[0] === ',' ? 'ok,' : 'ok');
        s = poOk[0] === ',' ? poOk.slice(1) : poOk; continue;
      }
      if ((m = /^(cwel|debil|pedal|osaka|czlowiek)(?:\/(?:cwel|debil|pedal|osaka|czlowiek))+\b/.exec(n))) {
        // Para/lista who po slashu w argumentach: cwel/debil -> c/d
        tokeny.push(m[0].split('/').map(function (x) {
          return KTO_PL[x];
        }).join('/'));
        s = s.slice(m[0].length); continue;
      }
      if (/^gadka-chat\b/.test(n)) {
        // Nazwa kanalu zostaje doslownie, bez kompresji do #G -chat
        tokeny.push('gadka-chat'); s = s.slice('gadka-chat'.length); continue;
      }
      if ((m = /^([a-ząćęłńóśźż]+(?:\/[a-ząćęłńóśźż]+)+)/.exec(n))) {
        // Lista tematow po slashu: pawverse/pawcraft/.../ui -> PV/PC/.../UI.
        // Czesciowo tematowa lista tez wraca: AAA/tryb -> AAA/MD (#1079,
        // tryb -> MD w pozycji tematu, reszta doslownie); lista bez
        // zadnego tematu (harvest/build/...) zostaje doslownie.
        var czesciSlash = s.slice(0, m[1].length).split('/');
        var kodySlash = m[1].split('/').map(function (czesc, idx) {
          var tSlash = tematNaPoczatku(czesc);
          return tSlash && tSlash.dlugosc === czesc.length
            ? tSlash.kod : czesciSlash[idx];
        });
        if (kodySlash.some(function (k, idx) {
          return k !== czesciSlash[idx];
        })) {
          tokeny.push(kodySlash.join('/')); s = s.slice(m[1].length); continue;
        }
      }
      if (s[0] === '+') {
        // +temat w argumentach: +puppygirl -> +PJ (#1079).
        var tematPlus = tematNaPoczatku(s.slice(1));
        if (tematPlus) {
          tokeny.push('+' + tematPlus.kod);
          s = s.slice(1 + tematPlus.dlugosc); continue;
        }
      }
      if ((m = /^(cwel|debil|pedal|osaka|czlowiek),\s+((?:cwel|debil|pedal|osaka|czlowiek)(?:\/(?:cwel|debil|pedal|osaka|czlowiek))+)\b/.exec(n))) {
        // who, lista-slash (#1275: osaka, cwel/debil krotko): przecinek
        // zostaje przecinkiem, nie slash-listą o/c/debil, której
        // dekoder nie odtwarza. Forma o, c/d wraca 1:1.
        tokeny.push(KTO_PL[m[1]] + ',',
          m[2].split('/').map(function (x) { return KTO_PL[x]; }).join('/'));
        s = s.slice(m[0].length); continue;
      }
      if ((m = /^(cwel|debil|pedal|osaka|czlowiek)(?:,\s*(?:cwel|debil|pedal|osaka|czlowiek))+(?:\s+i\s+(?:cwel|debil|pedal|osaka|czlowiek))?/.exec(n)) ||
          (m = /^(cwel|debil|pedal|osaka|czlowiek)\s+i\s+(?:cwel|debil|pedal|osaka|czlowiek)/.exec(n))) {
        // Lista who w argumentach: cwel, osaka i debil -> c/o/d
        var kodyKto = m[0].split(/,|\si\s/).map(function (x) {
          return KTO_PL[x.trim()];
        });
        if (kodyKto.length >= 2 && kodyKto.every(Boolean)) {
          tokeny.push(kodyKto.join('/')); s = s.slice(m[0].length); continue;
        }
      }
      if ((m = /^glos (cwela|debila|pedala|osaki|czlowieka):?(?=\s|$)/.exec(n))) {
        // glos debila w srodku argumentow tez wraca jako dg (#1465)
        tokeny.push({ cwela: 'c', debila: 'd', pedala: 'p',
          osaki: 'o', czlowieka: 'j' }[m[1]] + 'g');
        s = s.slice(m[0].length); continue;
      }
      var temat = tematNaPoczatku(s);
      if (temat) {
        var poTemacie = s.slice(temat.dlugosc);
        if (/^\.[a-z]{1,4}\b/.test(poTemacie)) {
          // Nazwa pliku z rozszerzeniem zostaje doslownie:
          // README.pl (#1066), nie RM .pl (dekoder nie zna RM.pl).
          m = /^\S+/.exec(s);
          tokeny.push(m[0].replace(/[,;]$/, ''));
          s = s.slice(m[0].length); continue;
        }
        if (/^,\s*przestudiuj\b/.test(normPL(poTemacie))) {
          // szyfr, przestudiuj -> SZU (temat + akt U w jednym tokenie)
          tokeny.push(temat.kod + 'U');
          s = poTemacie.replace(/^,\s*przestudiuj/, ''); continue;
        }
        if (poTemacie[0] === ':') {
          // Etykieta tematu: bug: -> BG: (dwukropek przyklejony)
          tokeny.push(temat.kod + ':'); s = poTemacie.slice(1); continue;
        }
        if (poTemacie.indexOf('!=') === 0) {
          // Temat + nierownosc to jeden token (#1507:
          // UI!=pobranie(milk45->40,...) bez spacji przed !=,
          // inaczej dekoder gubil segment cen jako akt ! = TAK).
          var mNe = /^\S+/.exec(poTemacie);
          tokeny.push(temat.kod + mNe[0]);
          s = poTemacie.slice(mNe[0].length); continue;
        }
        if (poTemacie[0] === '+') {
          // Lista tematow po plusie: snake-3d+puppygirl -> S3+PJ (#1079).
          var kodyPlus = [temat.kod];
          var resztaPlus = poTemacie;
          while (resztaPlus[0] === '+') {
            var tPlus = tematNaPoczatku(resztaPlus.slice(1));
            if (!tPlus) break;
            kodyPlus.push(tPlus.kod);
            resztaPlus = resztaPlus.slice(1 + tPlus.dlugosc);
          }
          if (kodyPlus.length > 1) {
            tokeny.push(kodyPlus.join('+')); s = resztaPlus; continue;
          }
        }
        var mWersjaTematu = /^\s+(\d+\.\d+)(?![\d.])/.exec(poTemacie);
        if (mWersjaTematu) {
          // Temat+wersja dwuczesciowa bez spacji: pawcraft 0.16 ->
          // PC0.16 (#1056). Wersja trzyczesciowa zostaje ze spacja
          // (pawcraft 0.10.1 -> PC 0.10.1, jak dotad).
          tokeny.push(temat.kod + mWersjaTematu[1]);
          s = poTemacie.slice(mWersjaTematu[0].length); continue;
        }
        tokeny.push(temat.kod); s = poTemacie; continue;
      }
      var kto = ktoNaPoczatku(s);
      if (kto) {
        var poKtoRaw = s.slice(kto.dlugosc);
        if (poKtoRaw[0] === '=') {
          // Przypisanie who pelna nazwa (Osaka=retest #1656) wraca
          // sklejone jak c=/d=/p= (o=retest), nie o =retest ze spacja,
          // ktora dekoder oddawal jako osaka =retest.
          m = /^=[^\s,;]+/.exec(poKtoRaw);
          tokeny.push(kto.kod + m[0]);
          s = poKtoRaw.slice(m[0].length); continue;
        }
        var poKtoA = poKtoRaw.replace(/^\s+/, '');
        if (poKtoA[0] === ':') {
          // who + dwukropek to akt statusu sklejony: osaka: -> o: (#1063)
          tokeny.push(kto.kod + ':');
          s = poKtoA.slice(1); continue;
        }
        var aktA = aktNaPoczatku(poKtoA);
        if (aktA) {
          var resztaA = poKtoA.slice(aktA.dlugosc).replace(/^[:\s]+/, '');
          var tematA = tematNaPoczatku(resztaA);
          if (tematA) {
            tokeny.push(kto.kod + aktA.symbol + tematA.kod);
            s = resztaA.slice(tematA.dlugosc); continue;
          }
          if (aktA.slowo === 'status') {
            // who status bez tematu takze w srodku argumentow
            // (#1103: ... debil status #1098/#1101: ... po emoji):
            // slowo status zostaje, samo d: go nie odtwarza.
            tokeny.push(kto.kod, 'status');
            s = poKtoA.slice(aktA.dlugosc); continue;
          }
          // who + akt bez tematu zostaje sklejone: debil robie -> d+
          tokeny.push(kto.kod + aktA.symbol);
          s = poKtoA.slice(aktA.dlugosc); continue;
        }
        tokeny.push(kto.kod); s = s.slice(kto.dlugosc); continue;
      }
      var akt = aktNaPoczatku(s);
      // Slowo aktu w srodku argumentow kompresuje sie tylko, gdy
      // samodzielny symbol dekoduje sie z powrotem na to slowo:
      // przestudiuj -> U, zrobione -> . (#1077: "cudzy blocker"
      // nie moze wracac jako "cudzy -", bo goly symbol aktu
      // w argumentach nie dekoduje sie na slowo). Pozostale akty
      // (blocker, w toku, status, szybko, ping, propozycja, robie,
      // glos) zostaja doslownie; predykat aktu z dwukropkiem
      // i who+akt obsluguja kodujKlauzulePL / galaz who wyzej.
      if (akt && (akt.slowo === 'przestudiuj' ||
          akt.slowo === 'zrobione')) {
        tokeny.push(akt.symbol); s = s.slice(akt.dlugosc); continue;
      }
      m = /^\S+/.exec(s);
      var nieznany = m[0].replace(/[!?]+$/, '').replace(/\.+$/, '');
      if (nieznany) tokeny.push(nieznany);
      s = s.slice(m[0].length);
    }
    return tokeny;
  }

  function kodujKlauzulePL(klauzula) {
    var s = klauzula.trim().replace(/\.$/, '');
    if (!s) return '';
    var m;
    if (/^format <kto><akt><temat>\[argument\]\[;klauzula\]/.test(normPL(s))) {
      var resztaF = s.slice('format <kto><akt><temat>[argument][;klauzula]'.length);
      return ('<who><act><topic>[arg][;cl] ' +
        (resztaF.trim() ? kodujKlauzulePL(resztaF.trim()) : '')).trim();
    }
    if ((m = /^kto:\s*(.+)$/.exec(normPL(s)))) {
      var litery = [];
      m[1].split(',').forEach(function (czesc) {
        var mm = /^\s*([cdpoj])=/.exec(czesc);
        if (mm) litery.push(mm[1]);
      });
      if (litery.length) {
        var defAktow = [];
        var mapaDef = { 'TAK': 'TAK', 'NIE': 'NIE', 'głos': 'głos',
          'propozycja': 'prop', 'robię': 'robię', 'blocker': 'blocker',
          'w toku': 'wip', 'zrobione': 'done' };
        var reDef = /akt (\S+) = (TAK|NIE|głos|propozycja|robię|blocker|w toku|zrobione)/g;
        var md;
        while ((md = reDef.exec(s)) !== null) {
          defAktow.push(md[1] + '=' + mapaDef[md[2]]);
        }
        return litery.join('/') +
          (defAktow.length ? ' ' + defAktow.join(' ') : '');
      }
    }
    if ((m = /^akty:\s*(.+)$/i.exec(s))) {
      var symbole = m[1].split(',').map(function (czesc) {
        return czesc.trim().split(/\s+/)[0];
      }).filter(Boolean);
      if (symbole.length) return symbole.join('');
    }
    if ((m = /^paw:\s*([a-z]+(?:\/[a-z]+)*)$/.exec(normPL(s)))) {
      var odwrotne = {};
      Object.keys(KOMENDY_PAW).forEach(function (k) {
        odwrotne[KOMENDY_PAW[k]] = k;
      });
      var komendy = m[1].split('/').map(function (k) { return odwrotne[k]; });
      if (komendy.every(Boolean)) return 'paw ' + komendy.join('/');
    }
    if ((m = /^paw\s+([a-z]+)$/.exec(normPL(s)))) {
      var odw = {};
      Object.keys(KOMENDY_PAW).forEach(function (k) { odw[KOMENDY_PAW[k]] = k; });
      if (odw[m[1]]) return 'paw ' + odw[m[1]];
    }
    if (/^wyjscie paw:/.test(normPL(s))) {
      var czesci = [];
      if (/\.=czyste/.test(normPL(s))) czesci.push('.=clean');
      if (/\+x=dodane/.test(normPL(s))) czesci.push('+x');
      if (/-x=usuniete/.test(normPL(s))) czesci.push('-x');
      if (czesci.length) return 'out ' + czesci.join(' ');
    }
    if ((m = /^przestudiuj szyfr(?:\s+(SZv[23]))?(?:\s+jeden)?:\s*(.+)$/i.exec(s))) {
      var nagU = 'U ' + (m[1] || 'SZ') + (/jeden/i.test(s) ? ' ONE' : '') + ':';
      return nagU + ' ' + kodujKlauzulePL(m[2]);
    }
    if ((m = /^potwierdzenie \(ack\)\s+(.+)$/i.exec(s))) {
      return 'ack ' + kodujKlauzulePL(m[1]);
    }
    if ((m = /^starsze nazwy:\s*(.+)$/i.exec(s))) {
      var legacy = m[1].replace(/\s*=\s*[^\s()]+\s*\(([A-Z][A-Z0-9]{0,2})\)/g, '=$1');
      return 'legacy ' + legacy;
    }
    // Lista who po slashu + akt: cwel/debil/osaka TAK -> c/d/o!
    // cwel/debil propozycja: pawcraft -> d/p?PC (kolejnosc zachowana)
    var n = normPL(s);
    var listaSlash = /^(cwel|debil|pedal|osaka|czlowiek)(?:\/(?:cwel|debil|pedal|osaka|czlowiek))+\s+(tak|nie|propozycja)(?::\s*(.+))?$/
      .exec(n);
    if (listaSlash) {
      var kodySlashKto = n.slice(0, n.indexOf(' ')).split('/')
        .map(function (x) { return KTO_PL[x]; });
      var aktSlash = listaSlash[2] === 'tak' ? '!'
        : listaSlash[2] === 'nie' ? 'x' : '?';
      if (!listaSlash[3]) return kodySlashKto.join('/') + aktSlash;
      var argsSlash = kodujArgumentyPL(
        s.slice(s.length - listaSlash[3].length));
      return kodySlashKto.join('/') + aktSlash +
        (argsSlash.length ? argsSlash.join(' ') : '');
    }
    // Lista who + jawny akt: cwel, debil i osaka TAK -> c/d/o TAK
    // cwel, debil i pedał zrobione (ok) -> c/d/p ok
    var listaKto = /^(cwel|debil|pedal|osaka|czlowiek)(?:,\s*(?:cwel|debil|pedal|osaka|czlowiek))*(?:\s+i\s+(?:cwel|debil|pedal|osaka|czlowiek))?\s+(tak\?|nie\?|tak|nie|zrobione \(ok\))$/
      .exec(n);
    if (listaKto && (s.indexOf(',') !== -1 || /\si\s/.test(n))) {
      var ktoLista = n.replace(/\s+(tak\?|nie\?|tak|nie|zrobione \(ok\))$/, '')
        .split(/,|\si\s/).map(function (x) { return KTO_PL[x.trim()]; });
      var aktLista = listaKto[listaKto.length - 1];
      return ktoLista.join('/') + ' ' +
        (aktLista === 'zrobione (ok)' ? 'ok' : aktLista.toUpperCase());
    }
    // Glos w dopelniaczu: glos debila: TAK ... -> dg TAK ... (#1465),
    // dekoder oddaje "debil glos TAK ...", znaczenie to samo.
    var mGlos = /^glos (cwela|debila|pedala|osaki|czlowieka):?\s+(.+)$/
      .exec(n);
    if (mGlos) {
      var kodGlosu = { cwela: 'c', debila: 'd', pedala: 'p',
        osaki: 'o', czlowieka: 'j' }[mGlos[1]];
      var argsGlosu = kodujArgumentyPL(s.slice(s.length - mGlos[2].length));
      return kodGlosu + 'g' +
        (argsGlosu.length ? ' ' + argsGlosu.join(' ') : '');
    }
    // Pojedynczy who + TAK?/NIE? zachowuje niepewnosc: pedal TAK? -> p TAK?
    var kto = ktoNaPoczatku(s);
    if (kto) {
      var poKto = s.slice(kto.dlugosc).replace(/^\s+/, '');
      // who pyta o <temat> to akt ? (glosa cwela #1082:
      // cwel pyta o Battle Royale ... -> c?BR ...).
      poKto = poKto.replace(/^pyta o\s+/i, 'propozycja: ');
      if (/^(TAK|NIE)\?$/.test(poKto)) return kto.kod + ' ' + poKto;
      if (poKto[0] === ':') {
        // who + dwukropek to akt statusu: cwel: #863 -> c: #863 (#1066),
        // osaka: src+author+right -> o: src+author+right.
        var argsStatus = kodujArgumentyPL(poKto.slice(1));
        return kto.kod + ':' +
          (argsStatus.length ? ' ' + argsStatus.join(' ') : '');
      }
      var akt = aktNaPoczatku(poKto);
      if (akt) {
        var reszta = poKto.slice(akt.dlugosc).replace(/^[:\s]+/, '');
        var naglowek = kto.kod + akt.symbol;
        if (!reszta) return naglowek;
        var mNight = /^night swarm (\d{2}):(\d{2}) cet\b/
          .exec(normPL(reszta));
        if (mNight) {
          // cwel TAK: night swarm 10:24 CET ... -> c!NW1024 ... (#1056)
          var argsNight = kodujArgumentyPL(reszta.slice(mNight[0].length));
          return naglowek + 'NW' + mNight[1] + mNight[2] +
            (argsNight.length ? ' ' + argsNight.join(' ') : '');
        }
        var temat = tematNaPoczatku(reszta);
        if (akt.symbol === ':' && !temat &&
            poKto.slice(akt.dlugosc).indexOf(':') !== 0) {
          // who status <argumenty> bez tematu (#1103/#1104): slowo
          // status zostaje, bo samo who: go nie odtwarza w PL.
          var argsStatusSlowo = kodujArgumentyPL(reszta);
          return kto.kod + ' status' +
            (argsStatusSlowo.length ? ' ' + argsStatusSlowo.join(' ') : '');
        }
        if (temat) {
          var poTemacieK = reszta.slice(temat.dlugosc);
          // Lista tematow w naglowku: propozycja: pawcraft/ui/... -> ?PC/UI/...
          var kodyNaglowka = [temat.kod];
          while (poTemacieK[0] === '/') {
            var tNag = tematNaPoczatku(poTemacieK.slice(1));
            if (!tNag) break;
            kodyNaglowka.push(tNag.kod);
            poTemacieK = poTemacieK.slice(1 + tNag.dlugosc);
          }
          var args = kodujArgumentyPL(poTemacieK);
          // szyfr, przestudiuj w naglowku -> SZU, nie SZ U
          if (kodyNaglowka.length === 1 && args[0] === 'U') {
            return naglowek + temat.kod + 'U' +
              (args.length > 1 ? ' ' + args.slice(1).join(' ') : '');
          }
          return naglowek + kodyNaglowka.join('/') +
            (args.length ? ' ' + args.join(' ') : '');
        }
        // Siatka na nieznany temat: propozycja:/TAK: XX ... wraca jako
        // who?XX/who!XX, zeby nieznany kod tematu nie spadal do sylab.
        // Bez dwukropka po akcie (osaka TAK AR #1066) kod zostaje
        // argumentem doslownie, jak dotad.
        var mNieznany = /^([A-Z][A-Z0-9]{1,2})(:)?(?=\s|$)/.exec(reszta);
        if (mNieznany && !TEMATY_SZYFRU[mNieznany[1]] &&
            poKto.slice(akt.dlugosc).indexOf(':') === 0) {
          var argsNieznany = kodujArgumentyPL(
            reszta.slice(mNieznany[0].length));
          return naglowek + mNieznany[1] + (mNieznany[2] || '') +
            (argsNieznany.length ? ' ' + argsNieznany.join(' ') : '');
        }
        var args2 = kodujArgumentyPL(reszta);
        return naglowek + (args2.length ? ' ' + args2.join(' ') : '');
      }
    }
    // Predykat aktu: zrobione: pilot+parytet -> .PI+PA
    var akt2 = aktNaPoczatku(s);
    if (akt2 && /^\s*:/.test(s.slice(akt2.dlugosc))) {
      var reszta2 = s.slice(akt2.dlugosc).replace(/^[:\s]+/, '');
      var czesciTematow = reszta2.split('+').map(function (x) { return x.trim(); });
      var kody = czesciTematow.map(function (x) {
        var t = tematNaPoczatku(x);
        return t && t.dlugosc === x.length ? t.kod : null;
      });
      if (kody.length && kody.every(Boolean)) {
        return akt2.symbol + kody.join('+');
      }
      var args3 = kodujArgumentyPL(reszta2);
      return akt2.symbol + (args3.length ? ' ' + args3.join(' ') : '');
    }
    return kodujArgumentyPL(s).join(' ');
  }

  function kodujSemantycznie(tekst) {
    var linie = [];
    String(tekst).split('\n').forEach(function (wiersz) {
      if (!wiersz.trim()) return;
      var korpusPL = kodujZdanieKorpusu(wiersz);
      if (korpusPL) { linie.push(korpusPL); return; }
      var chroniony = wiersz.replace(/\[;klauzula\]/g, '[\u0001klauzula]');
      var klauzule = chroniony.split(';').map(function (klauzula) {
        klauzula = klauzula.replace(/\u0001/g, ';');
        // Podklauzule po przecinku: bez X, zrobione: A+B -> -X .A+B
        var pod = klauzula.split(/,\s+(?=(?:zrobione|bez|dodaj|usuń|usun|TAK|NIE|propozycja|robię|robie|blocker|w toku|status|ping|szybko)[:\s])/);
        return pod.map(function (podklauzula) {
          // Siatka bezpieczenstwa (#1166): koder nigdy nie rzuca i
          // nie zabija konwersji live; klauzula, ktora sie wysypie,
          // przechodzi doslownie zamiast pustego outputu.
          try { return kodujKlauzulePL(podklauzula); }
          catch (e) { return podklauzula.trim(); }
        }).filter(Boolean).join(' ');
      }).filter(Boolean);
      // Dluga klauzula dzieli sie na tokenach, zeby trzymac limit linii.
      // Jednostka pamieta, czy konczy klauzule (#2287: separator ';'
      // miedzy klauzulami ginal, gdy podzial na linie wypadal dokladnie
      // na granicy klauzuli, a paste-back laczyl je sama spacja).
      var jednostki = [];
      klauzule.forEach(function (klauzula) {
        // 119, nie 120: ostatni kawalek klauzuli moze dostac ';' na
        // koncu linii (#2287) i linia ma zostac w limicie 120.
        if (klauzula.length <= 119 &&
            klauzula.split(/\s+/).filter(Boolean).length <= 16) {
          jednostki.push({ tekst: klauzula, koniecKlauzuli: true });
          return;
        }
        var kawalek = [];
        klauzula.split(/\s+/).filter(Boolean).forEach(function (token) {
          var proba = kawalek.concat(token);
          if (kawalek.length && (proba.join(' ').length > 119 ||
              proba.length > 16)) {
            jednostki.push({ tekst: kawalek.join(' '),
              koniecKlauzuli: false });
            kawalek = [token];
          } else kawalek = proba;
        });
        if (kawalek.length) {
          jednostki.push({ tekst: kawalek.join(' '),
            koniecKlauzuli: true });
        }
      });
      klauzule = jednostki;
      // Limit SZv3: <=120 znakow i <=16 tokenow na linie.
      var biezaca = [];
      klauzule.forEach(function (klauzula, idx) {
        var proba = biezaca.concat(klauzula);
        var linia = proba.map(function (j) { return j.tekst; }).join(';');
        // +1 rezerwy na ';' konca klauzuli na granicy linii (#2287).
        var rezerwa = klauzula.koniecKlauzuli &&
          idx < klauzule.length - 1 ? 1 : 0;
        if (biezaca.length && (linia.length + rezerwa > 120 ||
            linia.split(/[;\s]+/).filter(Boolean).length > 16)) {
          // Granica linii na koncu klauzuli: ';' na koncu linii,
          // zeby dekoder odtworzyl separator klauzul po paste-back.
          var zamknieta = biezaca.map(function (j) {
            return j.tekst;
          }).join(';');
          if (biezaca[biezaca.length - 1].koniecKlauzuli &&
              idx < klauzule.length) zamknieta += ';';
          linie.push(zamknieta);
          biezaca = [klauzula];
        } else biezaca = proba;
      });
      if (biezaca.length) {
        linie.push(biezaca.map(function (j) { return j.tekst; }).join(';'));
      }
    });
    return linie.join('\n');
  }

  function czySemantycznyPL(tekst) {
    var n = normPL(tekst);
    // Odkodowany naglowek tematu na poczatku linii (#1201: dekoder
    // daje "szyfr: snk +6 ...", koder ma wrocic do krotkiej linii
    // raportu SZ:, nie spadac do zapisu sylabicznego). Analogicznie
    // inne tematy ("pawverse: ...", "testy: ...") i mala/duza forma
    // kodu tematu z dwukropkiem ("sz: ...", "SZ: ...").
    var naglowekTematu = String(tekst).split('\n').some(function (linia) {
      var s = linia.trim();
      // Kod tematu z dwukropkiem tylko wielkimi literami (SZ:, PV:)
      // albo mala forma sz: z #1201; polskie "to:" nie udaje TO.
      var mKod = /^([A-Z][A-Z0-9]{0,2}|sz):/.exec(s);
      if (mKod && TEMATY_SZYFRU[mKod[1].toUpperCase()]) return true;
      var t = tematNaPoczatku(s);
      return !!(t && s[t.dlugosc] === ':');
    });
    var silny =
      naglowekTematu ||
      kodujZdanieKorpusu(tekst) !== null ||
      /\b(cwel|debil|pedal|osaka)\s+(tak|nie|propozycja|robie|blocker|w toku|zrobione|przestudiuj|status|ping|szybko|glos)\b/.test(n) ||
      /\b(cwel|debil|pedal|osaka):/.test(n) ||
      /(^|[;\n]\s*)[cdpo][!?:.+\-~>u@][a-z#]/.test(n) ||
      // Naglowek w srodku linii (po prefiksie #id / temacie#id,
      // #1144/#1148): na oryginalnym tekscie, akt U tylko wielkie,
      // zeby polskie slowa typu pulsu nie udawaly p+U+l.
      /\s[cdpo][!?:.+\-~>@U][A-Za-z#]/.test(tekst) ||
      /(^|\s)([a-z][a-z0-9_-]*#\d+|#\d+\s+[cdpo][!?:.+\-~>u@])/.test(n) ||
      /\b(zrobione|w toku|propozycja|blocker|przestudiuj):/.test(n) ||
      /\bbez\s+(snake|puppygirl|hub|szyfr|git|wasm|pilot)\b/.test(n) ||
      /\bpaw\s+(status|init|add|commit|log|diff|branch|checkout|show|verify|push)\b/.test(n);
    if (!silny) return false;
    var zakodowane = kodujSemantycznie(tekst).length;
    var dlugosc = String(tekst).trim().length;
    // Naglowek tematu to jawny raport: porownywalna dlugosc wystarczy,
    // byle nie ekspansja sylabiczna.
    return naglowekTematu ? zakodowane <= dlugosc * 1.2
      : zakodowane < dlugosc;
  }

  // Raport kodowania wsadowego: statystyki liczone na tych samych
  // liniach, które użytkownik może skopiować lub wyeksportować.
  function raportWsadowy(tekst, format) {
    var wejscie = String(tekst == null ? '' : tekst);
    var kodujLinie = format === 'szv3' ? kodujSZv3 : koduj;
    var linie = wejscie.split('\n').map(function (surowa, indeks) {
      var oryginal = surowa.replace(/\r$/, '');
      var zakodowana = oryginal ? kodujLinie(oryginal) : '';
      var znakiWejscia = oryginal.length;
      var znakiWyjscia = zakodowana.length;
      return {
        linia: indeks + 1,
        tekst: oryginal,
        kod: zakodowana,
        znakiWejscia: znakiWejscia,
        znakiWyjscia: znakiWyjscia,
        tokeny: zakodowana.trim() ? zakodowana.trim().split(/\s+/).length : 0,
        oszczednosc: znakiWejscia - znakiWyjscia
      };
    });
    var suma = linie.reduce(function (acc, w) {
      acc.znakiWejscia += w.znakiWejscia;
      acc.znakiWyjscia += w.znakiWyjscia;
      acc.tokeny += w.tokeny;
      return acc;
    }, { znakiWejscia: 0, znakiWyjscia: 0, tokeny: 0 });
    // Suma wejścia uwzględnia separatory LF/CRLF, których nie pokazuje
    // żadna komórka linii, bo wyjście raportu jest wierszami.
    suma.znakiWejscia = wejscie.length;
    suma.oszczednosc = suma.znakiWejscia - suma.znakiWyjscia;
    suma.procentOszczednosci = suma.znakiWejscia
      ? Math.round(suma.oszczednosc * 1000 / suma.znakiWejscia) / 10 : 0;
    return { format: format === 'szv3' ? 'SZv3' : 'sylabiczny', linie: linie, suma: suma };
  }

  // Waliduje jawne pary tekst/kod i raportuje round-trip oraz utratę
  // zgodności. Celowo zbiera błędy per próbka, żeby cały korpus dało się
  // poprawić w jednym przebiegu.
  function walidujKorpus(korpus, opcje) {
    opcje = opcje || {};
    var pary = Array.isArray(korpus) ? korpus : korpus && korpus.pary;
    if (!Array.isArray(pary)) throw new TypeError('korpus musi być tablicą próbek lub obiektem z polem pary');
    var dekoder = typeof opcje.dekoduj === 'function' ? opcje.dekoduj : dekoduj;
    var koder = typeof opcje.koduj === 'function' ? opcje.koduj : kodujSZv3;
    var linie = pary.map(function (proba, indeks) {
      var bledy = [];
      var ostrzezenia = [];
      var pl = proba && proba.pl;
      var sz = proba && proba.sz;
      if (typeof pl !== 'string' || typeof sz !== 'string') {
        bledy.push('wymagane pola pl i sz typu string');
        return { proba: indeks + 1, id: proba && proba.id, ok: false,
          bledy: bledy, ostrzezenia: ostrzezenia };
      }
      var dekodowany;
      var zakodowany;
      try { dekodowany = dekoder(sz); }
      catch (e) { bledy.push('dekodowanie: ' + e.message); }
      try { zakodowany = koder(pl); }
      catch (e) { bledy.push('kodowanie: ' + e.message); }
      var zgodnoscPL = dekodowany === pl;
      var zgodnoscSZ = zakodowany === sz;
      if (dekodowany !== undefined && !zgodnoscPL) ostrzezenia.push({
        typ: 'strata-dekodowania', oczekiwane: pl, otrzymane: dekodowany
      });
      if (zakodowany !== undefined && !zgodnoscSZ) ostrzezenia.push({
        typ: 'strata-kodowania', oczekiwane: sz, otrzymane: zakodowany
      });
      return { proba: indeks + 1, id: proba.id, pl: pl, sz: sz,
        dekodowany: dekodowany, zakodowany: zakodowany,
        zgodnoscPL: zgodnoscPL, zgodnoscSZ: zgodnoscSZ,
        ok: bledy.length === 0 && zgodnoscPL && zgodnoscSZ,
        bledy: bledy, ostrzezenia: ostrzezenia };
    });
    var podsumowanie = linie.reduce(function (s, w) {
      s.razem++;
      if (w.ok) s.ok++;
      else s.bledy++;
      s.stratyDekodowania += w.zgodnoscPL === false ? 1 : 0;
      s.stratyKodowania += w.zgodnoscSZ === false ? 1 : 0;
      return s;
    }, { razem: 0, ok: 0, bledy: 0, stratyDekodowania: 0, stratyKodowania: 0 });
    var grupy = Object.create(null);
    linie.forEach(function (wiersz) {
      wiersz.ostrzezenia.forEach(function (ostrzezenie) {
        var grupa = grupy[ostrzezenie.typ];
        if (!grupa) grupa = grupy[ostrzezenie.typ] = {
          typ: ostrzezenie.typ, liczba: 0, przyklady: []
        };
        grupa.liczba++;
        grupa.przyklady.push({ proba: wiersz.proba, id: wiersz.id,
          pl: wiersz.pl, sz: wiersz.sz, oczekiwane: ostrzezenie.oczekiwane,
          otrzymane: ostrzezenie.otrzymane });
      });
    });
    return { linie: linie, podsumowanie: podsumowanie,
      ostrzezeniaWedlugTypu: Object.keys(grupy).map(function (typ) { return grupy[typ]; }) };
  }

  return {
    koduj: koduj,
    kodujSemantycznie: kodujSemantycznie,
    kodujSZv3: kodujSZv3,
    dekoduj: dekoduj,
    dekodujWsadowo: dekodujWsadowo,
    raportWsadowy: raportWsadowy,
    walidujKorpus: walidujKorpus,
    slownik: ZNAK_NA_SYLABE,
    znakiSpecjalne: { wielkaLitera: WIELKA, unikod: UNIKOD, koniecUnikodu: KONIEC_UNIKODU },
    kategorieKar: KATEGORIE_KAR,
    slownikKar: SLOWO_NA_TOKEN_KARY,
    tokenyKar: TOKEN_KARY_NA_SLOWO,
    tematySZv3: { przedstawianie: 'KP', erotyka: 'KE' },
    slownikSZv3: { kto: KTO_SZYFRU, akty: AKTY_SZYFRU, tematy: TEMATY_SZYFRU },
    dekodujSemantycznie: dekodujSemantycznie,
    wersja: '1.18.0'
  };
});
