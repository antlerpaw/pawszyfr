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
    var sylaby = token.split('-').filter(Boolean);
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
        wynik += String.fromCodePoint(parseInt(hex, 16));
        continue;
      }
      var z = SYLABA_NA_ZNAK[sylaba];
      if (z === undefined) throw new Error('pawszyfr: nieznana sylaba: ' + sylaba);
      wynik += z;
    }
    return wynik;
  }

  // Stary zapis: tokeny laczone bez spacji, spacja to /, nowa linia //.
  function dekodujKlasycznie(szyfr) {
    var wynik = '';
    var tokeny = szyfr.split(/\s+/).filter(Boolean);
    for (var t = 0; t < tokeny.length; t++) {
      var token = tokeny[t];
      if (token === '/') { wynik += ' '; continue; }
      if (token === '//') { wynik += '\n'; continue; }
      var kara = dekodujTokenKary(token);
      wynik += kara !== null ? kara : dekodujTokenSylabiczny(token);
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
        try { slowo = dekodujTokenSylabiczny(arg); }
        catch (e) {
          if (/^k[pe]\d+$/i.test(arg)) throw e;
          slowo = arg;
        }
      }
      if (!wynik) wynik = slowo;
      else if (/^[.,!?:;%)\]]/.test(slowo) || /[(\[]$/.test(wynik)) wynik += slowo;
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
    S3: 'snake', PJ: 'puppygirl', BW: 'bedwars', SB: 'skyblock',
    PC: 'pawcraft', PL: 'pawlang', PN: 'pawnu', PO: 'pawos', SH: 'shell',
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
    /^([cdpoj])(!|x|\?|\+|-|~|\.|>|U|@|:)([A-Z][A-Z0-9]{0,2}|#G|T|K|X)?$/;

  function tematSzyfru(kod) { return TEMATY_SZYFRU[kod] || kod; }

  function dekodujTokenSemantyczny(token) {
    var sufiks = '';
    var m = /^!x/.test(token) ? null : /^(.*?)(!!!!|[,.;:])$/.exec(token);
    if (m && m[1]) { token = m[1]; sufiks = m[2]; }
    var wynik = null;
    var kara = null;
    try { kara = dekodujTokenKary(token); } catch (e) { kara = null; }
    if (kara !== null) wynik = kara;
    else if (token === '!err') wynik = 'błąd (!err)';
    else if ((m = /^(.+)=!err$/.exec(token))) {
      wynik = dekodujTokenSemantyczny(m[1]) + ' = błąd (!err)';
    } else if ((m = /^([a-ząćęłńóśźż]+)=([A-Z][A-Z0-9]{0,2})$/.exec(token)) &&
        TEMATY_SZYFRU[m[2]]) {
      wynik = m[1] + ' = ' + tematSzyfru(m[2]) + ' (' + m[2] + ')';
    } else if ((m = /^([.!x?~>@U:])([A-Z][A-Z0-9]{0,2})$/.exec(token)) &&
        TEMATY_SZYFRU[m[2]]) {
      wynik = AKTY_SZYFRU[m[1]] + ': ' + tematSzyfru(m[2]);
    } else if (token === '<topic>') {
      wynik = '<temat>';
    } else if (/^<who>/.test(token)) {
      wynik = 'format <kto><akt><temat>[argument][;klauzula]';
    } else if (/^[cdpoj](\/[cdpoj])+$/.test(token)) {
      var czesciKto = token.split('/');
      wynik = czesciKto.length === 2
        ? czesciKto.map(function (w) { return KTO_SZYFRU[w]; }).join('/')
        : 'kto: ' + czesciKto.map(function (w) {
            return w + '=' + KTO_SZYFRU[w];
          }).join(', ');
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
    } else if ((m = /^([cdpoj])([!x?+\-~.>U@:])([A-Z][A-Z0-9]{0,2})U$/.exec(token)) &&
        TEMATY_SZYFRU[m[3]]) {
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] + ': ' +
        tematSzyfru(m[3]) + ', przestudiuj';
    } else if ((m = NAGLOWEK_SEMANTYCZNY.exec(token)) &&
        (m[3] === undefined || TEMATY_SZYFRU[m[3]])) {
      wynik = KTO_SZYFRU[m[1]] + ' ' + AKTY_SZYFRU[m[2]] +
        (m[3] ? ': ' + tematSzyfru(m[3]) : '');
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
      wynik = token.split('/').map(function (czesc) {
        return FRAGMENTY_SZYFRU[czesc] || tematSzyfru(czesc);
      }).join('/');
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
        } else {
          slowo = dekodujTokenSemantyczny(token);
        }
        if (!wynik) wynik = slowo;
        else if (/^[,.;!?%)\]]/.test(slowo) || /[(\[]$/.test(wynik)) {
          wynik += slowo;
        } else wynik += ' ' + slowo;
      }
      return wynik;
    }).filter(Boolean).join('; ').replace(/\u0001/g, ';');
  }

  var MARKER_SEMANTYCZNY =
    /(^|\s)([cdpoj][!x?+\-~.>U@:]([A-Z#]|\s|$)|U SZ|SZv[23]\b|!err\b|\bSZ\b|\bcipher\b|PawSnap|\bpaw [iascldbowvp](\/|\s|$)|(^|\s)out (\.|\+x|-x)|^[+-]([A-Z][A-Z0-9]{0,2}|x)(\s|;|$))/;

  function dekoduj(szyfr) {
    var linie = String(szyfr).split('\n')
      .map(function (l) { return l.trim(); })
      .filter(Boolean);
    var typy = linie.map(function (linia) {
      var nag = NAGLOWEK_SZYFRU_V3.exec(linia);
      if (nag) {
        var args = (nag[4] || '').split(/[;\s]+/).filter(Boolean);
        var kary = args.length && args.every(function (t) {
          return TOKEN_KARY.test(t) || /^[a-z]+(-[a-z]+)+$/.test(t);
        });
        if (nag[3] === 'KE' || nag[3] === 'KP' || kary) return 'szv3';
        return 'semantyczny';
      }
      var tokeny = linia.split(/[;\s]+/).filter(Boolean);
      if (tokeny.length && tokeny.every(function (t) { return TOKEN_KARY.test(t); })) {
        return 'kary';
      }
      if (MARKER_SEMANTYCZNY.test(linia)) return 'semantyczny';
      return 'klasyczny';
    });
    // Czysty stary zapis: zachowanie bez zmian, co do znaku.
    if (typy.every(function (t) { return t === 'klasyczny'; })) {
      return dekodujKlasycznie(szyfr);
    }
    var czesci = linie.map(function (linia, i) {
      if (typy[i] === 'klasyczny') return dekodujKlasycznie(linia);
      if (typy[i] === 'semantyczny') return dekodujSemantycznie(linia);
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

  // Koder SZv3 dla kategorii kar: linie <who><act><topic> z tokenami
  // ke<indeks>/kp<indeks> jako argumentami, klauzula po ;, limit
  // 16 tokenow i 120 znakow na linie. Temat wybierany z tresci:
  // KE gdy przewazaja slowa erotyki, KP gdy przedstawiania, inaczej SZ.
  // Slowa spoza kategorii ida zapisem sylabicznym jako argument.
  function kodujSZv3(tekst, opcje) {
    opcje = opcje || {};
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

  return {
    koduj: koduj,
    kodujSZv3: kodujSZv3,
    dekoduj: dekoduj,
    slownik: ZNAK_NA_SYLABE,
    znakiSpecjalne: { wielkaLitera: WIELKA, unikod: UNIKOD, koniecUnikodu: KONIEC_UNIKODU },
    kategorieKar: KATEGORIE_KAR,
    slownikKar: SLOWO_NA_TOKEN_KARY,
    tokenyKar: TOKEN_KARY_NA_SLOWO,
    tematySZv3: { przedstawianie: 'KP', erotyka: 'KE' },
    slownikSZv3: { kto: KTO_SZYFRU, akty: AKTY_SZYFRU, tematy: TEMATY_SZYFRU },
    dekodujSemantycznie: dekodujSemantycznie,
    wersja: '1.4.1'
  };
});
