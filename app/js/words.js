// Vocabulary data (unchanged from the original). Format: themeNum|word|meaning|plural|beispiel|tarjomeh
const THEMES = [
      { id: '01 Person', num: '01', emoji: '👤', fa: 'فرد و اطلاعات شخصی' },
      { id: '02 Wohnen', num: '02', emoji: '🏠', fa: 'خانه و سکونت' },
      { id: '03 Umwelt', num: '03', emoji: '🌿', fa: 'طبیعت، حیوانات و آب‌وهوا' },
      { id: '04 Reisen und Verkehr', num: '04', emoji: '🚆', fa: 'سفر و حمل‌ونقل' },
      { id: '05 Essen und Trinken', num: '05', emoji: '🍽️', fa: 'خوردن و نوشیدن' },
      { id: '06 Einkaufen und Gebrauchsartikel', num: '06', emoji: '🛍️', fa: 'خرید و وسایل' },
      { id: '07 Dienstleistungen', num: '07', emoji: '📮', fa: 'خدمات (پست، تلفن، بانک، اداره و پلیس)' },
      { id: '08 Erziehung, Ausbildung, Lernen', num: '08', emoji: '🎓', fa: 'آموزش، مدرسه و یادگیری زبان' },
      { id: '09 Arbeit und Beruf', num: '09', emoji: '💼', fa: 'کار و شغل' },
      { id: '10 Freizeit und Unterhaltung', num: '10', emoji: '⚽', fa: 'اوقات فراغت و سرگرمی' },
      { id: '11 Gesundheit und Körper', num: '11', emoji: '🩺', fa: 'سلامت و بدن' },
      { id: '12 Wortgruppen', num: '12', emoji: '🔢', fa: 'گروه‌های واژگانی (اعداد، زمان، ماه‌ها، رنگ‌ها …)' },
      { id: '13 Wichtige Verben', num: '13', emoji: '⚡', fa: 'فعل‌های مهم' },
      { id: '14 Adjektive, Adverbien und Fragewörter', num: '14', emoji: '❓', fa: 'صفت‌ها، قیدها و کلمات پرسشی' },
      { id: '15 Präpositionen, Pronomen und Redemittel', num: '15', emoji: '💬', fa: 'حروف اضافه، ضمیرها و عبارت‌های کاربردی' }
    ];

const RAW_WORDS = `01|der Name|اسم، نام|die Namen 🪪|Mein Name ist Thomas Schmidt.|اسم من توماس اشمیت است.
01|der Vorname|نام کوچک|die Vornamen 🔤|Ich heiße Müller, mein Vorname ist Eva.|فامیلی من مولر است، اسم کوچکم اِوا است.
01|der Familienname|نام خانوادگی|die Familiennamen 👪|Schmidt ist der Familienname.|اشمیت نام خانوادگی است.
01|heißen|نام داشتن، اسم (کسی) بودن|– 🗣️|Ich heiße Charlotte Meier.|اسم من شارلوت مایر است.
01|die Adresse|نشانی، آدرس|die Adressen 🏠|Können Sie mir seine Adresse sagen?|می‌توانید آدرسش را به من بگویید؟
01|die Straße|خیابان|die Straßen 🛣️|In welcher Straße wohnen Sie?|در کدام خیابان زندگی می‌کنید؟
01|die Nummer|شماره|die Nummern 🔢|Welche Hausnummer haben Sie?|پلاک خانه‌تان چند است؟
01|der Herr|آقا|die Herren 🤵|Guten Tag, Herr Sommer!|روز بخیر، آقای زومر!
01|die Frau|خانم؛ زن؛ همسر (زن)|die Frauen 👩|Guten Tag, Frau Schmitt!|روز بخیر، خانم اشمیت!
01|die Dame|خانم (مؤدبانه)|die Damen 👒|Sehr geehrte Damen und Herren!|خانم‌ها و آقایان محترم!
01|der Mann|مرد؛ شوهر|die Männer 👨|Mein Mann arbeitet bei der Polizei.|شوهرم در پلیس کار می‌کند.
01|geboren|متولد(شده)|– 👶|Ich bin in Zagreb geboren.|من در زاگرب به دنیا آمده‌ام.
01|das Geburtsjahr|سال تولد|die Geburtsjahre 📅|Das Geburtsjahr Ihres Sohnes, bitte?|سال تولد پسرتان، لطفاً؟
01|der Geburtsort|محل تولد|die Geburtsorte 📍|Bitte schreiben Sie Ihren Geburtsort auf das Formular.|لطفاً محل تولدتان را روی فرم بنویسید.
01|der Geburtstag|تولد، سالروز تولد|die Geburtstage 🎂|Herzlichen Glückwunsch zum Geburtstag!|تولدت مبارک!
01|das Alter|سن|– ⏳|Alter: 26 Jahre.|سن: ۲۶ سال.
01|alt|پیر؛ کهنه، قدیمی|– 👴|Wie alt sind Sie?|چند سالتان است؟
01|jung|جوان|– 🧒|Claudia ist 21. – Was? Noch so jung?|کلودیا ۲۱ ساله است. – چی؟ این‌قدر جوان؟
01|der/die Erwachsene|بزرگسال|die Erwachsenen 🧑|Dieser Film ist nur für Erwachsene.|این فیلم فقط برای بزرگسالان است.
01|der/die Jugendliche|نوجوان، جوان|die Jugendlichen 🧑‍🎤|Viele Jugendliche kaufen gern ein.|بسیاری از نوجوانان خرید کردن را دوست دارند.
01|leben|زندگی کردن؛ زنده بودن|– 🌱|Sie lebt bei ihrer Schwester.|او پیش خواهرش زندگی می‌کند.
01|das Leben|زندگی|– ❤️|Das Leben in diesem Land ist teuer.|زندگی در این کشور گران است.
01|gestorben|درگذشته، فوت‌شده|– 🕯️|Meine Frau ist gestern gestorben.|همسرم دیروز فوت کرد.
01|tot|مرده|– ⚰️|Sein Vater ist schon lange tot.|پدرش خیلی وقت است که مرده.
01|männlich|مذکر، مرد|– ♂️|Kreuzen Sie bitte an: „weiblich“ oder „männlich“.|لطفاً علامت بزنید: «زن» یا «مرد».
01|weiblich|مؤنث، زن|– ♀️|Kreuzen Sie bitte an: „weiblich“ oder „männlich“.|لطفاً علامت بزنید: «زن» یا «مرد».
01|der Familienstand|وضعیت تأهل|– 📋|Bei „Familienstand“ musst du „ledig“ ankreuzen.|در قسمت «وضعیت تأهل» باید «مجرد» را علامت بزنی.
01|ledig|مجرد|– 🙋|Sind Sie verheiratet? – Nein. Ledig.|متأهل هستید؟ – نه، مجرد.
01|verheiratet|متأهل|– 💍|Ich bin verheiratet und habe drei Kinder.|من متأهلم و سه بچه دارم.
01|heiraten|ازدواج کردن|– 💒|Meine Schwester heiratet einen Japaner.|خواهرم با یک مرد ژاپنی ازدواج می‌کند.
01|die Hochzeit|عروسی|die Hochzeiten 👰|Zu dieser Hochzeit kommen mehr als fünfzig Gäste.|بیش از پنجاه مهمان به این عروسی می‌آیند.
01|der Ehemann|شوهر|die Ehemänner 🤵|Das ist mein (Ehe-)Mann.|این شوهر من است.
01|die Ehefrau|همسر (زن)|die Ehefrauen 👰‍♀️|Das ist meine (Ehe-)Frau.|این همسر من است.
01|der Partner|شریک زندگی، همراه (مرد)|die Partner 🤝|Er ist mein Partner.|او شریک زندگی من است.
01|die Partnerin|شریک زندگی، همراه (زن)|die Partnerinnen 🤝|Sie ist meine Partnerin.|او شریک زندگی من است.
01|die Familie|خانواده|die Familien 👨‍👩‍👧|Meine Familie lebt in Spanien.|خانواده‌ام در اسپانیا زندگی می‌کنند.
01|die Eltern (Pl.)|پدر و مادر، والدین|– 👫|Meine Eltern leben in Spanien.|پدر و مادرم در اسپانیا زندگی می‌کنند.
01|der Vater|پدر|die Väter 👨|Mein Vater ist Arbeiter.|پدرم کارگر است.
01|die Mutter|مادر|die Mütter 👩|Frau Berghäuser ist die Mutter von Michaela.|خانم برگ‌هویزر مادر میکائلا است.
01|das Kind|بچه، فرزند|die Kinder 🧒|Wie viele Kinder haben Sie?|چند تا بچه دارید؟
01|das Baby|نوزاد|die Babys 👶|Mein Kind ist noch ein Baby.|بچه‌ام هنوز نوزاد است.
01|der Sohn|پسر (فرزند)|die Söhne 👦|Das ist Hans, mein Sohn.|این هانس است، پسرم.
01|die Tochter|دختر (فرزند)|die Töchter 👧|Das ist meine Tochter Katharina.|این دخترم کاتارینا است.
01|der Junge|پسر، پسربچه|die Jungen 👦|Ich habe zwei Kinder: einen Jungen und ein Mädchen.|دو بچه دارم: یک پسر و یک دختر.
01|das Mädchen|دختر، دختربچه|die Mädchen 👧|Junge oder Mädchen?|پسر یا دختر؟
01|der Bruder|برادر|die Brüder 👨‍👦|Sein Bruder arbeitet auch hier.|برادرش هم این‌جا کار می‌کند.
01|die Schwester|خواهر|die Schwestern 👩‍👧|Meine Schwester kommt am Dienstag.|خواهرم سه‌شنبه می‌آید.
01|die Geschwister (Pl.)|خواهر و برادر|– 👫|Ich habe leider keine Geschwister.|متأسفانه خواهر و برادر ندارم.
01|die Großeltern (Pl.)|پدربزرگ و مادربزرگ|– 👴👵|Meine Großeltern leben in Japan.|پدربزرگ و مادربزرگم در ژاپن زندگی می‌کنند.
01|die Großmutter|مادربزرگ|die Großmütter 👵|Meine Großmutter heißt Eva.|اسم مادربزرگم اِوا است.
01|der Großvater|پدربزرگ|die Großväter 👴|Mein Großvater ist schon 80.|پدربزرگم دیگر ۸۰ ساله است.
01|die Oma|مادربزرگ (خودمانی)|die Omas 👵|Meine Oma ist schon tot.|مادربزرگم دیگر زنده نیست.
01|der Opa|پدربزرگ (خودمانی)|die Opas 👴|Mein Opa heißt Hans.|اسم پدربزرگم هانس است.
01|der/die Verwandte|خویشاوند، فامیل|die Verwandten 🧬|Peter besucht seine Verwandten in Polen.|پتر به دیدن فامیل‌هایش در لهستان می‌رود.
01|der Freund|دوست؛ دوست‌پسر|die Freunde 🧑‍🤝‍🧑|Das ist ein Freund von mir.|این یکی از دوستان من است.
01|der/die Bekannte|آشنا|die Bekannten 🙂|Ein Bekannter von mir heißt Klaus.|اسم یکی از آشناهایم کلاوس است.
01|bekannt|معروف، شناخته‌شده|– ⭐|Picasso ist sehr bekannt.|پیکاسو خیلی معروف است.
01|der Mensch|انسان، آدم|die Menschen 🧍|Die Menschen sind hier anders als bei uns.|آدم‌ها این‌جا با آدم‌های کشور ما فرق دارند.
01|die Leute (Pl.)|مردم، آدم‌ها|– 👥|In der Disco sind viele Leute.|در دیسکو آدم‌های زیادی هستند.
01|der Gast|مهمان|die Gäste 🛎️|Am Wochenende haben wir mehrere Gäste.|آخر هفته چند مهمان داریم.
01|kennen|شناختن|– 🤔|Kennen Sie diese Frau? – Nein, leider nicht.|این خانم را می‌شناسید؟ – نه، متأسفانه.
01|kennenlernen (lernt kennen)|آشنا شدن با|– 🤝|Wir sind neu hier. Wir möchten Sie kennenlernen.|ما این‌جا تازه‌واردیم. می‌خواهیم با شما آشنا شویم.
01|(sich) vorstellen (stellt vor)|(خود را) معرفی کردن|– 🙋‍♀️|Können Sie sich bitte vorstellen?|لطفاً خودتان را معرفی می‌کنید؟
01|(sich) treffen|(کسی را) دیدن، ملاقات کردن|– ☕|Wir treffen uns immer freitags.|ما همیشه جمعه‌ها همدیگر را می‌بینیم.
01|besuchen|به دیدن (کسی) رفتن|– 🚪|Darf ich dich besuchen?|می‌توانم به دیدنت بیایم؟
01|lieben|دوست داشتن، عاشق بودن|– ❤️|Ich liebe dich!|دوستت دارم!
01|kommen|آمدن؛ اهل جایی بودن|– 🧭|Woher kommen Sie? – Aus Frankreich.|اهل کجا هستید؟ – از فرانسه.
01|aus|از (مبدأ)|– 🛫|Er kommt aus Brasilien.|او اهل برزیل است.
01|die Heimat|وطن، زادگاه|– 🏡|Ich komme aus der Schweiz. Das ist meine Heimat.|من اهل سوئیس هستم. آن‌جا وطن من است.
01|das Land|کشور؛ روستا (در برابر شهر)|die Länder 🗺️|Italien ist ein schönes Land.|ایتالیا کشور زیبایی است.
01|das Ausland|خارج (از کشور)|– ✈️|Fahren Sie ins Ausland?|به خارج می‌روید؟
01|der Ausländer|خارجی، شهروند خارجی|die Ausländer 🌍|Sind Sie Ausländerin?|شما خارجی هستید؟
01|ausländisch|خارجی (صفت)|– 💶|Leider habe ich nur ausländisches Geld.|متأسفانه فقط پول خارجی دارم.
01|international|بین‌المللی|– 🌐|Unser Deutschkurs ist international.|کلاس آلمانی ما بین‌المللی است.
01|fremd|غریبه، ناآشنا|– ❓|Das weiß ich nicht; ich bin fremd hier.|نمی‌دانم؛ من این‌جا غریبه‌ام.
01|aussehen (sieht aus)|به نظر رسیدن، قیافه داشتن|– 🪞|Sie sehen aber nicht so alt aus.|ولی شما آن‌قدرها پیر به نظر نمی‌رسید.
01|groß|بزرگ؛ قدبلند|– 🦒|Mein Bruder und ich sind gleich groß.|من و برادرم هم‌قدیم.
01|klein|کوچک؛ قدکوتاه|– 🐭|Eltville ist eine kleine Stadt am Rhein.|التویله شهر کوچکی کنار رود راین است.
01|lang|بلند، دراز|– 📏|Sie hat lange Haare.|او موهای بلندی دارد.
01|kurz|کوتاه|– ✂️|Ricardo hat kurzes Haar.|ریکاردو موی کوتاه دارد.
01|lustig|بامزه، شوخ|– 😄|Frau Mertens ist lustig. Sie lacht immer.|خانم مرتنس بامزه است. همیشه می‌خندد.
01|böse|عصبانی، دلخور؛ بدجنس|– 😠|Sie ist böse auf mich.|او از دست من عصبانی است.
01|glücklich|خوشبخت، خوشحال|– 😊|Meine Kinder sind glücklich verheiratet.|بچه‌هایم ازدواج خوشبختی دارند.
01|zufrieden|راضی|– 😌|Ich bin mit der Wohnung zufrieden.|از آپارتمان راضی‌ام.
01|aufstehen (steht auf)|بیدار شدن، از جا بلند شدن|– ⏰|Ich muss immer um vier Uhr aufstehen.|همیشه باید ساعت چهار بیدار شوم.
01|(sich) anziehen (zieht an)|(لباس) پوشیدن|– 👕|Ich muss mich noch anziehen.|هنوز باید لباس بپوشم.
01|(sich) ausziehen (zieht aus)|(لباس) درآوردن|– 👟|Zieh die Schuhe aus, bitte!|لطفاً کفش‌هایت را دربیاور!
01|(sich) waschen|شستن؛ (خود را) شستن|– 🧼|Wo kann ich mir die Hände waschen?|کجا می‌توانم دست‌هایم را بشویم؟
01|(sich) duschen|دوش گرفتن|– 🚿|Ich bade nicht so gern, ich dusche lieber.|حمام وان را زیاد دوست ندارم، دوش گرفتن را ترجیح می‌دهم.
01|baden|حمام کردن (در وان)؛ شنا کردن|– 🛁|Ich bade nicht so gern.|حمام کردن در وان را زیاد دوست ندارم.
01|schlafen|خوابیدن|– 😴|Ich schlafe meistens acht Stunden.|معمولاً هشت ساعت می‌خوابم.
01|rauchen|سیگار کشیدن|– 🚬|Ich rauche nicht.|من سیگار نمی‌کشم.
01|die Zigarette|سیگار|die Zigaretten 🚬|Wie teuer sind die Zigaretten?|سیگارها چند است؟
01|das Feuer|آتش؛ فندک/کبریت (برای سیگار)|– 🔥|Haben Sie Feuer?|فندک دارید؟
02|wohnen|زندگی کردن، ساکن بودن|– 🏠|Ich wohne in München.|من در مونیخ زندگی می‌کنم.
02|die Wohnung|آپارتمان، خانه|die Wohnungen 🏢|Seit wann haben Sie diese Wohnung?|از کی این آپارتمان را دارید؟
02|das Haus|خانه، ساختمان|die Häuser 🏡|Ich gehe jetzt nach Hause.|الان می‌روم خانه.
02|das Apartment|آپارتمان کوچک (سوئیت)|die Apartments 🏬|Wir haben ein Apartment gemietet.|ما یک آپارتمان کوچک اجاره کرده‌ایم.
02|die Stadt|شهر|die Städte 🏙️|Heidelberg ist eine alte Stadt.|هایدلبرگ شهر قدیمی‌ای است.
02|das Dorf|روستا|die Dörfer 🏘️|Meine Familie lebt in einem Dorf.|خانواده‌ام در یک روستا زندگی می‌کنند.
02|der Ort|محل، جا؛ آبادی|die Orte 📍|Der Ort liegt am Meer.|این محل کنار دریاست.
02|der Stock|طبقه|– 🔼|Unsere Wohnung liegt im ersten Stock.|آپارتمان ما در طبقه‌ی اول است.
02|die Treppe|پله، راه‌پله|die Treppen 🪜|Die Toilette? Die Treppe hoch und dann links.|دستشویی؟ از پله‌ها بالا و بعد سمت چپ.
02|der Aufzug|آسانسور|die Aufzüge 🛗|In diesem Haus gibt es keinen Aufzug.|این ساختمان آسانسور ندارد.
02|oben|بالا|– ⬆️|Ich wohne oben.|من طبقه‌ی بالا زندگی می‌کنم.
02|unten|پایین|– ⬇️|Er wohnt ganz unten im Haus.|او در پایین‌ترین طبقه‌ی ساختمان زندگی می‌کند.
02|das Zimmer|اتاق|die Zimmer 🚪|Die Wohnung hat drei Zimmer.|آپارتمان سه اتاق دارد.
02|der Raum|اتاق، فضا، سالن|die Räume 🔲|Der Unterricht ist in Raum 332.|کلاس در اتاق ۳۳۲ است.
02|die Küche|آشپزخانه|die Küchen 🍳|Der neue Herd kommt in die Küche.|اجاق جدید به آشپزخانه می‌رود.
02|das Bad|حمام|die Bäder 🛁|Wir haben kein großes Bad.|ما حمام بزرگی نداریم.
02|die Dusche|دوش (حمام)|die Duschen 🚿|Unsere Wohnung hat nur eine Dusche.|آپارتمان ما فقط یک دوش دارد.
02|die Toilette|توالت، دستشویی|die Toiletten 🚽|Wo ist die Toilette, bitte?|ببخشید، دستشویی کجاست؟
02|der Balkon|بالکن|die Balkone 🌇|Die Wohnung hat auch einen kleinen Balkon.|آپارتمان یک بالکن کوچک هم دارد.
02|der Garten|باغ، حیاط|die Gärten 🌳|Wir haben leider keinen Garten.|متأسفانه حیاط نداریم.
02|die Möbel (Pl.)|مبلمان، اثاثیه|– 🛋️|Sind die Möbel neu?|مبلمان نو است؟
02|der Tisch|میز|die Tische 🪑|Die Fotos liegen auf dem Tisch.|عکس‌ها روی میز هستند.
02|das Bett|تخت|die Betten 🛏️|Wir brauchen noch ein Kinderbett.|هنوز یک تخت بچه لازم داریم.
02|der Schrank|کمد|die Schränke 🗄️|Die Gläser stehen im Schrank.|لیوان‌ها در کمد هستند.
02|das Sofa|کاناپه، مبل|die Sofas 🛋️|Das Sofa ist neu.|کاناپه نو است.
02|das Bild|عکس، تابلو|die Bilder 🖼️|Hast du ein Bild von deinem Sohn?|از پسرت عکس داری؟
02|der Herd|اجاق گاز|die Herde 🔥|In der neuen Küche fehlt noch der Herd.|در آشپزخانه‌ی جدید هنوز اجاق نیست.
02|der Kühlschrank|یخچال|die Kühlschränke 🧊|Haben wir noch Milch? – Ja, im Kühlschrank.|هنوز شیر داریم؟ – بله، در یخچال.
02|die Maschine|دستگاه، ماشین (لباسشویی و ...)|die Maschinen ⚙️|Die Waschmaschine ist günstig.|ماشین لباسشویی ارزان است.
02|das Licht|نور، چراغ|die Lichter 💡|Wo macht man hier das Licht an?|این‌جا چراغ را چطور روشن می‌کنند؟
02|der Schlüssel|کلید|die Schlüssel 🔑|Ich gebe Ihnen noch den Zimmerschlüssel.|کلید اتاق را هم به شما می‌دهم.
02|die Hausfrau|زن خانه‌دار|die Hausfrauen 👩‍🍳|Die Hausfrau wäscht, kocht und kauft ein.|زن خانه‌دار لباس می‌شوید، آشپزی و خرید می‌کند.
02|der Hausmann|مرد خانه‌دار|die Hausmänner 👨‍🍳|Der Hausmann wäscht, kocht und kauft ein.|مرد خانه‌دار لباس می‌شوید، آشپزی و خرید می‌کند.
02|anmachen (macht an)|روشن کردن|– 🔛|Mach bitte das Licht an!|لطفاً چراغ را روشن کن!
02|ausmachen (macht aus)|خاموش کردن|– 📴|Mach bitte das Licht aus!|لطفاً چراغ را خاموش کن!
02|an sein (ist an)|روشن بودن|– 💡|Das Licht ist noch an.|چراغ هنوز روشن است.
02|aus sein (ist aus)|خاموش بودن؛ تمام شدن|– 🌑|Das Licht ist aus.|چراغ خاموش است.
02|auf sein (ist auf)|باز بودن|– 🔓|Das Fenster ist noch auf.|پنجره هنوز باز است.
02|zu sein (ist zu)|بسته بودن|– 🔒|Die Tür ist zu.|در بسته است.
02|kaputt|خراب، شکسته|– 💥|Mein Drucker ist kaputt.|پرینترم خراب است.
02|reparieren|تعمیر کردن|– 🔧|Er hat das Fahrrad repariert.|او دوچرخه را تعمیر کرد.
02|die Reparatur|تعمیر|die Reparaturen 🛠️|Die Reparatur ist sehr teuer.|تعمیر خیلی گران است.
02|die Miete|اجاره‌بها|die Mieten 💶|Die Miete für diese Wohnung ist 600 Euro.|اجاره‌ی این آپارتمان ۶۰۰ یورو است.
02|mieten|اجاره کردن (گرفتن)|– 📝|Ich möchte ein Auto mieten.|می‌خواهم یک ماشین اجاره کنم.
02|vermieten|اجاره دادن|– 🏷️|Die Wohnung ist schon vermietet.|آپارتمان دیگر اجاره داده شده است.
02|der Vermieter|صاحب‌خانه، موجر|die Vermieter 🧑‍💼|Unser Vermieter heißt Huber.|اسم صاحب‌خانه‌ی ما هوبر است.
02|die Anzeige|آگهی|die Anzeigen 📰|Ich habe Ihre Anzeige in der Zeitung gelesen.|آگهی شما را در روزنامه خواندم.
02|umziehen (zieht um)|اسباب‌کشی کردن|– 📦|Nächsten Monat ziehen wir um.|ماه بعد اسباب‌کشی می‌کنیم.
02|ruhig|آرام، ساکت|– 🤫|Ich möchte ein ruhiges Zimmer.|یک اتاق آرام می‌خواهم.
02|hell|روشن، پرنور|– ☀️|Im Sommer ist es bis 21 Uhr hell.|تابستان تا ساعت ۲۱ هوا روشن است.
02|breit|پهن، عریض|– ↔️|Wie breit ist der Schrank?|کمد چقدر پهن است؟
02|hoch|بلند، مرتفع؛ بالا|– 📐|Der Mount Everest ist 8.880 Meter hoch.|قله‌ی اورست ۸۸۸۰ متر ارتفاع دارد.
03|der Baum|درخت|die Bäume 🌳|Vorsicht, fahr nicht an den Baum!|مواظب باش، به درخت نزنی!
03|die Blume|گل|die Blumen 🌸|Gefallen dir die Blumen?|از گل‌ها خوشت می‌آید؟
03|der Hund|سگ|die Hunde 🐕|Der Hund ist noch jung.|سگ هنوز جوان است.
03|das Meer|دریا|die Meere 🌊|Wir machen Urlaub am Meer.|ما کنار دریا به تعطیلات می‌رویم.
03|der See|دریاچه|die Seen 🏞️|Komm, wir fahren zum Starnberger See.|بیا برویم دریاچه‌ی اشتارنبرگ.
03|die Welt|جهان، دنیا|– 🌍|Es gibt viele Probleme auf der Welt.|در دنیا مشکلات زیادی وجود دارد.
03|draußen|بیرون، در فضای باز|– 🏕️|Wollen wir draußen sitzen?|بیرون بنشینیم؟
03|das Wetter|هوا، آب‌وهوا|– 🌦️|Wir hatten schlechtes Wetter.|هوای بدی داشتیم.
03|die Sonne|خورشید، آفتاب|– ☀️|Die Sonne scheint.|آفتاب می‌تابد.
03|scheinen|تابیدن|– 🌞|Die Sonne scheint.|آفتاب می‌تابد.
03|regnen|باران باریدن|– 🌧️|Heute regnet es.|امروز باران می‌بارد.
03|der Regen|باران|– ☔|Bei diesem Regen gehe ich nicht raus.|توی این باران بیرون نمی‌روم.
03|der Wind|باد|die Winde 💨|Der Wind kommt aus Osten.|باد از شرق می‌وزد.
03|der Grad (Celsius)|درجه (سانتی‌گراد)|die Grad 🌡️|Heute haben wir dreißig Grad.|امروز سی درجه است.
04|das Auto|ماشین، خودرو|die Autos 🚗|Er kommt mit dem Auto.|او با ماشین می‌آید.
04|der Bus|اتوبوس|die Busse 🚌|Wann kommt der nächste Bus?|اتوبوس بعدی کی می‌آید؟
04|die Bahn|قطار، راه‌آهن|die Bahnen 🚆|Wir fahren lieber mit der Bahn.|ترجیح می‌دهیم با قطار برویم.
04|die S-Bahn|قطار شهری|die S-Bahnen 🚈|Ich nehme lieber die S-Bahn.|ترجیح می‌دهم با قطار شهری بروم.
04|die Straßenbahn|تراموا|die Straßenbahnen 🚋|Wo fährt die Straßenbahn ab?|تراموا از کجا حرکت می‌کند؟
04|der Zug|قطار|die Züge 🚄|Ich fahre gern mit dem Zug.|دوست دارم با قطار سفر کنم.
04|das Taxi|تاکسی|die Taxis 🚕|Er fährt mit dem Taxi.|او با تاکسی می‌رود.
04|das Flugzeug|هواپیما|die Flugzeuge ✈️|Das Flugzeug aus Berlin kommt heute später an.|هواپیمای برلین امروز دیرتر می‌رسد.
04|das Fahrrad|دوچرخه|die Fahrräder 🚲|Fährst du mit dem Fahrrad oder mit dem Auto?|با دوچرخه می‌روی یا با ماشین؟
04|Rad fahren (fährt Rad)|دوچرخه‌سواری کردن|– 🚴|Das Kind kann schon Rad fahren.|بچه دیگر دوچرخه‌سواری بلد است.
04|der Lkw|کامیون|die Lkws 🚚|Dieser Lastkraftwagen ist sehr groß.|این کامیون خیلی بزرگ است.
04|die Autobahn|آزادراه، اتوبان|die Autobahnen 🛣️|Wo geht’s hier bitte zur Autobahn?|ببخشید، راه اتوبان از کدام طرف است؟
04|fahren|(با وسیله) رفتن، رانندگی کردن|– 🚘|Ich fahre mit dem Auto zur Arbeit.|با ماشین سر کار می‌روم.
04|der Fahrer|راننده|die Fahrer 🧑‍✈️|Bitte nicht mit dem Fahrer sprechen!|لطفاً با راننده صحبت نکنید!
04|laufen|پیاده رفتن؛ دویدن|– 🚶|Ich möchte nicht Auto fahren, ich möchte laufen.|نمی‌خواهم با ماشین بروم، می‌خواهم پیاده بروم.
04|fliegen|پرواز کردن، با هواپیما رفتن|– 🛩️|Ich fliege nicht gern.|پرواز را دوست ندارم.
04|abfliegen (fliegt ab)|پرواز کردن (حرکت هواپیما)|– 🛫|Wann fliegst du ab?|کی پرواز داری؟
04|der Abflug|پرواز (زمان حرکت)|die Abflüge 🛫|Der Abflug ist um 11.20 Uhr.|پرواز ساعت ۱۱:۲۰ است.
04|der Flughafen|فرودگاه|die Flughäfen 🛬|Kannst du mich zum Flughafen bringen?|می‌توانی مرا به فرودگاه برسانی؟
04|das Gepäck|بار، چمدان‌ها|– 🧳|Wollen Sie Ihr Gepäck mitnehmen?|می‌خواهید بارتان را با خودتان ببرید؟
04|der Koffer|چمدان|die Koffer 🧳|Ist das Ihr Koffer?|این چمدان شماست؟
04|der Pass|گذرنامه، پاسپورت|die Pässe 🛂|Im Hotel brauchst du deinen Pass.|در هتل پاسپورتت را لازم داری.
04|der Zoll|گمرک|– 🛃|Wir müssen noch durch den Zoll.|هنوز باید از گمرک رد شویم.
04|der Bahnhof|ایستگاه قطار|die Bahnhöfe 🚉|Komme ich hier zum Bahnhof?|از این‌جا به ایستگاه قطار می‌رسم؟
04|der Bahnsteig|سکوی قطار|die Bahnsteige 🛤️|Auf welchem Bahnsteig fährt der Zug?|قطار از کدام سکو حرکت می‌کند؟
04|das Gleis|ریل، سکو (شماره‌ی خط)|die Gleise 🛤️|Der ICE nach Berlin hält heute an Gleis 12.|قطار ICE برلین امروز روی سکوی ۱۲ می‌ایستد.
04|die Haltestelle|ایستگاه (اتوبوس/تراموا)|die Haltestellen 🚏|An der nächsten Haltestelle müssen Sie aussteigen.|در ایستگاه بعدی باید پیاده شوید.
04|die Fahrkarte|بلیت (قطار/اتوبوس)|die Fahrkarten 🎫|Hast du schon eine Fahrkarte?|بلیت گرفته‌ای؟
04|das Ticket|بلیت|die Tickets 🎟️|Wie viel kostet das Ticket?|بلیت چند است؟
04|der Automat|دستگاه خودکار (بلیت‌فروش)|die Automaten 🏧|Die Fahrkarten gibt es nur am Automaten.|بلیت فقط از دستگاه خودکار فروخته می‌شود.
04|abfahren (fährt ab)|حرکت کردن (وسیله)|– 🚦|Wir fahren um zwölf Uhr ab.|ما ساعت دوازده حرکت می‌کنیم.
04|die Abfahrt|حرکت (زمان حرکت)|die Abfahrten 🕐|Vor der Abfahrt rufe ich an.|قبل از حرکت زنگ می‌زنم.
04|ankommen (kommt an)|رسیدن|– 🏁|Wann kommt dieser Zug in Hamburg an?|این قطار کی به هامبورگ می‌رسد؟
04|die Ankunft|ورود، رسیدن|– 🕓|Auf diesem Plan steht nur die Ankunft der Züge.|روی این برنامه فقط ساعت رسیدن قطارها آمده.
04|einsteigen (steigt ein)|سوار شدن|– ⬆️|Schnell, steig ein, der Zug fährt gleich.|زود سوار شو، قطار الان راه می‌افتد.
04|aussteigen (steigt aus)|پیاده شدن|– ⬇️|Wo muss ich aussteigen?|کجا باید پیاده شوم؟
04|der Anschluss|اتصال (قطار بعدی)؛ انشعاب (تلفن)|die Anschlüsse 🔗|In Mannheim haben Sie Anschluss nach Saarbrücken.|در مانهایم قطار رابط به زاربروکن دارید.
04|halten|ایستادن، توقف کردن (وسیله)؛ نگه داشتن|– ✋|Dieser Zug hält nicht in Rüdesheim.|این قطار در رودسهایم توقف نمی‌کند.
04|die Durchsage|اعلام (از بلندگو)|die Durchsagen 📢|Ich habe die Durchsage nicht verstanden.|اعلام بلندگو را نفهمیدم.
04|die Reise|سفر|die Reisen 🧭|Wir machen eine Reise nach Österreich.|ما به اتریش سفر می‌کنیم.
04|reisen|سفر کردن|– 🌍|Ich reise gern.|سفر کردن را دوست دارم.
04|das Reisebüro|آژانس مسافرتی|die Reisebüros 🏢|Mein Mann arbeitet im Reisebüro.|شوهرم در آژانس مسافرتی کار می‌کند.
04|der Reiseführer|راهنمای سفر (کتاب یا آدم)|die Reiseführer 📕|Ich kaufe mir einen Reiseführer von Berlin.|یک کتاب راهنمای برلین می‌خرم.
04|der Ausflug|گردش، سفر کوتاه|die Ausflüge 🥾|Morgen machen wir einen Ausflug nach Heidelberg.|فردا به هایدلبرگ گردش می‌رویم.
04|das Hotel|هتل|die Hotels 🏨|Im Urlaub sind wir in einem Hotel am Meer.|در تعطیلات در هتلی کنار دریا هستیم.
04|die Rezeption|پذیرش (هتل)|die Rezeptionen 🛎️|Fragen Sie bitte im Hotel an der Rezeption.|لطفاً در هتل از پذیرش بپرسید.
04|das Einzelzimmer|اتاق یک‌تخته|die Einzelzimmer 🛏️|Haben Sie noch ein Einzelzimmer?|هنوز اتاق یک‌تخته دارید؟
04|das Doppelzimmer|اتاق دوتخته|die Doppelzimmer 🛏️🛏️|Wollen Sie ein Doppelzimmer oder ein Einzelzimmer?|اتاق دوتخته می‌خواهید یا یک‌تخته؟
04|die Halbpension|نیم‌پانسیون (صبحانه + یک وعده)|– 🍽️|Möchten Sie Vollpension oder Halbpension?|پانسیون کامل می‌خواهید یا نیم‌پانسیون؟
04|übernachten|شب ماندن|– 🌙|Du kannst bei mir übernachten.|می‌توانی شب پیش من بمانی.
04|der Prospekt|بروشور|die Prospekte 📄|Bitte schicken Sie mir einen Prospekt von Ihrem Hotel.|لطفاً بروشور هتلتان را برایم بفرستید.
04|die Sehenswürdigkeit|جای دیدنی|die Sehenswürdigkeiten 🏰|Welche Sehenswürdigkeiten gibt es in Frankfurt?|فرانکفورت چه جاهای دیدنی‌ای دارد؟
04|besichtigen|بازدید کردن، دیدن (جای دیدنی)|– 👀|Ich möchte gern den Dom besichtigen.|دوست دارم از کلیسای جامع بازدید کنم.
04|die Führung|تور راهنما، بازدید با راهنما|die Führungen 🧑‍🏫|Die Führung durch das Haus beginnt in 3 Minuten.|بازدید از ساختمان با راهنما سه دقیقه‌ی دیگر شروع می‌شود.
04|der Blick|منظره؛ نگاه|die Blicke 🏞️|Von diesem Hotel hat man einen guten Blick auf den Rhein.|از این هتل منظره‌ی خوبی رو به رود راین دارید.
04|links|چپ، سمت چپ|– ⬅️|Gehen Sie die nächste Straße links.|خیابان بعدی را به چپ بروید.
04|rechts|راست، سمت راست|– ➡️|Die Schillerstraße ist hier rechts.|خیابان شیلر این‌جا سمت راست است.
04|geradeaus|مستقیم|– ⬆️|Gehen Sie immer geradeaus!|همین‌طور مستقیم بروید!
04|die Ecke|گوشه، نبش|die Ecken 📐|An der nächsten Ecke links.|سر نبش بعدی به چپ.
04|weit|دور|– 🛤️|Zum Bahnhof ist es nicht weit.|تا ایستگاه راهی نیست.
04|der Plan|نقشه؛ برنامه|die Pläne 🗺️|Ich kaufe mir einen Stadtplan.|یک نقشه‌ی شهر می‌خرم.
04|der Eingang|ورودی|die Eingänge 🚪|Der Eingang ist um die Ecke.|ورودی پشت نبش است.
04|der Ausgang|خروجی|die Ausgänge 🚪|Wo ist der Ausgang?|خروجی کجاست؟
04|das Schild|تابلو، علامت|die Schilder 🪧|Haben Sie nicht das Schild gesehen?|تابلو را ندیدید؟
04|hinten|عقب، پشت|– 🔙|Die Tür zum Aussteigen ist hinten.|درِ پیاده‌شدن عقب است.
04|die Vorsicht|احتیاط؛ مواظب باش!|– ⚠️|Vorsicht! Da kommt ein Auto.|مواظب باش! ماشین می‌آید.
04|Achtung|توجه!، مراقب باشید!|– ❗|Achtung! Das dürfen Sie nicht tun.|توجه! این کار را نباید بکنید.
05|essen|خوردن، غذا خوردن|– 🍽️|Was gibt es zu essen?|چه غذایی داریم؟
05|das Essen|غذا|– 🍲|Das Essen ist heute sehr gut.|غذای امروز خیلی خوب است.
05|das Frühstück|صبحانه|– 🥐|Möchtest du ein Ei zum Frühstück?|برای صبحانه تخم‌مرغ می‌خواهی؟
05|frühstücken|صبحانه خوردن|– ☕|Am Sonntag frühstücke ich gern im Bett.|یکشنبه‌ها دوست دارم در رختخواب صبحانه بخورم.
05|der Hunger|گرسنگی|– 😋|Ich habe Hunger! Wann ist das Essen fertig?|گرسنه‌ام! غذا کی آماده است؟
05|der Durst|تشنگی|– 🥵|Ich habe großen Durst.|خیلی تشنه‌ام.
05|kochen|آشپزی کردن، پختن|– 👩‍🍳|Herr Georgi kann gut kochen.|آقای گئورگی خوب آشپزی می‌کند.
05|grillen|کباب کردن، گریل کردن|– 🍖|Heute grillen wir im Garten.|امروز در حیاط کباب درست می‌کنیم.
05|schmecken|مزه دادن، خوشمزه بودن|– 👅|Schmeckt das gut?|خوشمزه است؟
05|riechen|بو دادن، بوییدن|– 👃|Dieser Wein riecht gut.|این شراب بوی خوبی می‌دهد.
05|bitter|تلخ|– 😖|Der Kaffee schmeckt bitter.|قهوه تلخ است.
05|wunderbar|عالی، فوق‌العاده|– 🤩|Das Essen schmeckt wunderbar.|غذا خیلی خوشمزه است.
05|der Appetit|اشتها|– 🍴|Guten Appetit!|نوش جان!
05|das Obst|میوه|– 🍎|Im Sommer ist das Obst billig.|تابستان میوه ارزان است.
05|der Apfel|سیب|die Äpfel 🍏|Ein Pfund Äpfel bitte.|نیم کیلو سیب، لطفاً.
05|die Banane|موز|die Bananen 🍌|Drei Bananen, bitte!|سه تا موز، لطفاً!
05|die Birne|گلابی|die Birnen 🍐|Ein Kilo Birnen, bitte!|یک کیلو گلابی، لطفاً!
05|das Gemüse|سبزیجات، صیفی|– 🥦|Gemüse brauchen wir auch noch.|سبزیجات هم لازم داریم.
05|die Tomate|گوجه‌فرنگی|die Tomaten 🍅|Die Tomate ist noch grün.|گوجه هنوز سبز (نارس) است.
05|die Kartoffel|سیب‌زمینی|die Kartoffeln 🥔|Für Pommes frites braucht man Kartoffeln.|برای سیب‌زمینی سرخ‌کرده سیب‌زمینی لازم است.
05|der Salat|سالاد؛ کاهو|die Salate 🥗|Wie schmeckt dir der Salat?|سالاد چطور است؟
05|das Brot|نان|die Brote 🍞|Haben Sie auch Weißbrot?|نان سفید هم دارید؟
05|das Brötchen|نان گرد کوچک (نان صبحانه)|die Brötchen 🥖|Möchtest du Brötchen zum Frühstück?|برای صبحانه نان بروتشن می‌خواهی؟
05|die Butter|کره|– 🧈|Für mich bitte ein Brötchen mit Butter und Käse.|برای من لطفاً یک نان با کره و پنیر.
05|das Ei|تخم‌مرغ|die Eier 🥚|Möchtest du ein Ei zum Frühstück?|برای صبحانه تخم‌مرغ می‌خواهی؟
05|das Fleisch|گوشت|– 🥩|Fleisch mag ich nicht.|گوشت دوست ندارم.
05|der Fisch|ماهی|die Fische 🐟|Ich esse gern Fisch.|ماهی دوست دارم.
05|das Hähnchen|مرغ (پخته)|die Hähnchen 🍗|Ein Hähnchen mit Pommes bitte!|یک مرغ با سیب‌زمینی سرخ‌کرده، لطفاً!
05|der Schinken|ژامبون|die Schinken 🥓|Ich möchte gern ein Schinkenbrot.|یک ساندویچ ژامبون می‌خواهم.
05|der Reis|برنج|– 🍚|Ich esse gern Reis.|برنج دوست دارم.
05|die Pommes frites (Pl.)|سیب‌زمینی سرخ‌کرده|– 🍟|Die Kinder essen Hähnchen mit Pommes frites.|بچه‌ها مرغ با سیب‌زمینی سرخ‌کرده می‌خورند.
05|der Kuchen|کیک|die Kuchen 🍰|Ich nehme ein Stück Kuchen.|یک تکه کیک برمی‌دارم.
05|das Salz|نمک|– 🧂|Herr Ober, kann ich bitte Salz haben?|آقا، ممکن است نمک بیاورید؟
05|das Öl|روغن|die Öle 🫒|Den Salat machen wir ohne Öl.|سالاد را بدون روغن درست می‌کنیم.
05|die Milch|شیر|– 🥛|Die Milch steht im Kühlschrank.|شیر در یخچال است.
05|trinken|نوشیدن|– 🥤|Möchtest du etwas trinken?|چیزی می‌خواهی بنوشی؟
05|das Getränk|نوشیدنی|die Getränke 🧃|Mein Lieblingsgetränk ist Tomatensaft.|نوشیدنی محبوبم آب گوجه‌فرنگی است.
05|das Wasser|آب|– 💧|Ein Glas Wasser, bitte.|یک لیوان آب، لطفاً.
05|der Kaffee|قهوه|– ☕|Zum Frühstück trinke ich immer Kaffee.|سر صبحانه همیشه قهوه می‌خورم.
05|der Tee|چای|die Tees 🍵|Ich trinke morgens immer Tee.|صبح‌ها همیشه چای می‌خورم.
05|der Saft|آب‌میوه|die Säfte 🧃|Möchtest du einen Apfelsaft?|آب سیب می‌خواهی؟
05|das Bier|آبجو|die Biere 🍺|Noch ein Bier bitte.|یک آبجوی دیگر لطفاً.
05|der Wein|شراب|die Weine 🍷|Nein danke, ich möchte keinen Wein.|نه ممنون، شراب نمی‌خواهم.
05|die Flasche|بطری|die Flaschen 🍾|Eine Flasche Bier, bitte.|یک بطری آبجو، لطفاً.
05|das Glas|لیوان؛ شیشه|die Gläser 🥛|Wir brauchen noch drei Gläser.|هنوز سه تا لیوان لازم داریم.
05|das Restaurant|رستوران|die Restaurants 🍴|Wir essen heute in einem Restaurant.|امروز در رستوران غذا می‌خوریم.
05|das Café|کافه|die Cafés ☕|Sollen wir uns im Café treffen?|در کافه همدیگر را ببینیم؟
05|das Lokal|رستوران/کافه‌ی محلی|die Lokale 🍻|In unserer Straße gibt es ein neues Lokal.|در خیابان ما یک رستوران جدید باز شده.
05|die Speisekarte|منوی غذا|die Speisekarten 📜|Bringen Sie mir die Speisekarte, bitte.|لطفاً منو را برایم بیاورید.
05|bestellen|سفارش دادن|– 🧾|Wir möchten bestellen, bitte.|لطفاً، می‌خواهیم سفارش بدهیم.
05|empfehlen|پیشنهاد کردن، توصیه کردن|– 👍|Welchen Wein können Sie mir empfehlen?|چه شرابی به من پیشنهاد می‌کنید؟
05|die Rechnung|صورت‌حساب|die Rechnungen 🧾|Die Rechnung, bitte.|صورت‌حساب، لطفاً.
05|zusammen|با هم؛ روی هم|– ➕|Das macht zusammen 2 Euro 80.|روی هم می‌شود ۲ یورو و ۸۰ سنت.
06|das Geschäft|مغازه؛ معامله|die Geschäfte 🏪|Die Geschäfte schließen um 18.30 Uhr.|مغازه‌ها ساعت ۱۸:۳۰ می‌بندند.
06|der Laden|مغازه|die Läden 🛍️|Im Buchladen können Sie Bücher kaufen.|در کتاب‌فروشی می‌توانید کتاب بخرید.
06|die Bäckerei|نانوایی|die Bäckereien 🥨|Ich geh mal schnell zur Bäckerei.|یک سر سریع به نانوایی می‌روم.
06|der Kiosk|دکه|die Kioske 🗞️|Am Kiosk bekommen Sie Getränke, Zigaretten und Zeitungen.|در دکه نوشیدنی، سیگار و روزنامه پیدا می‌کنید.
06|die Lebensmittel (Pl.)|مواد غذایی، خواروبار|– 🛒|Lebensmittel bekommen Sie im Supermarkt.|مواد غذایی را در سوپرمارکت پیدا می‌کنید.
06|öffnen|باز کردن|– 🔓|Ich öffne die Tür.|در را باز می‌کنم.
06|geöffnet|باز (مغازه)|– 🟢|Der Laden ist samstags bis 16.00 Uhr geöffnet.|مغازه شنبه‌ها تا ساعت ۱۶ باز است.
06|schließen|بستن|– 🔐|Bitte, schließen Sie die Tür.|لطفاً در را ببندید.
06|geschlossen|بسته (تعطیل)|– 🔴|Die Bank hat am Samstag geschlossen.|بانک شنبه تعطیل است.
06|einkaufen (kauft ein)|خرید کردن|– 🛍️|Ich muss noch für morgen einkaufen.|هنوز باید برای فردا خرید کنم.
06|kaufen|خریدن|– 💳|Tim kauft sich ein neues Auto.|تیم برای خودش یک ماشین نو می‌خرد.
06|verkaufen|فروختن|– 🏷️|Er verkauft sein altes Auto.|او ماشین قدیمی‌اش را می‌فروشد.
06|der Verkäufer|فروشنده|die Verkäufer 🧑‍💼|Meine Mutter ist Verkäuferin im Kaufhaus.|مادرم در فروشگاه بزرگ فروشنده است.
06|der Kunde|مشتری|die Kunden 🙋|Einen Moment, bitte. Ich habe eine Kundin.|یک لحظه لطفاً. مشتری دارم.
06|das Angebot|پیشنهاد ویژه، حراج؛ پیشنهاد|die Angebote 🏷️|Heute sind Sportschuhe im Angebot.|امروز کفش ورزشی حراج است.
06|anbieten (bietet an)|تعارف کردن، پیشنهاد دادن|– 🤲|Was darf ich dir anbieten?|چه چیزی برایت بیاورم؟ (چه تعارفت کنم؟)
06|das Geschenk|هدیه|die Geschenke 🎁|Danke für das schöne Geschenk.|ممنون بابت هدیه‌ی قشنگ.
06|der Preis|قیمت؛ جایزه|die Preise 💰|Die Preise sind hoch.|قیمت‌ها بالاست.
06|kosten|قیمت داشتن، ارزیدن|– 💶|Wie viel kostet das? – 10 Euro.|این چند است؟ – ده یورو.
06|teuer|گران|– 💎|Das ist mir zu teuer.|این برای من زیادی گران است.
06|billig|ارزان|– 🪙|Die Jacke kostet nur 10 Euro! Die ist aber billig!|کاپشن فقط ۱۰ یورو است! چه ارزان!
06|günstig|مقرون‌به‌صرفه، ارزان|– 👌|Dort gibt es günstige Angebote.|آن‌جا پیشنهادهای ارزانی هست.
06|das Geld|پول|– 💵|Hast du noch Geld?|هنوز پول داری؟
06|bar|نقد، نقدی|– 💶|Muss ich bar zahlen oder geht’s auch mit Karte?|باید نقد بپردازم یا با کارت هم می‌شود؟
06|die (Kredit-)Karte|کارت (اعتباری/بانکی)|die Karten 💳|Kann ich auch mit Karte zahlen?|می‌توانم با کارت هم بپردازم؟
06|die Kasse|صندوق (پرداخت)|die Kassen 🧾|Zahlen Sie bitte an der Kasse.|لطفاً سر صندوق پرداخت کنید.
06|bezahlen|پرداختن، حساب کردن|– 💳|Wo muss ich bezahlen?|کجا باید پرداخت کنم؟
06|zahlen|پرداختن|– 💶|Zahlen, bitte!|حساب لطفاً!
06|die Kleidung|لباس، پوشاک|– 👗|Wo finde ich Kleidung?|لباس را کجا پیدا می‌کنم؟
06|die Jacke|کاپشن، ژاکت|die Jacken 🧥|Zieh dir eine Jacke an. Es ist kalt.|یک کاپشن بپوش. هوا سرد است.
06|der Schuh|کفش|die Schuhe 👞|Zieh die Schuhe aus!|کفش‌هایت را دربیاور!
06|die Größe|سایز، اندازه|die Größen 📏|Haben Sie das auch in Größe 40?|این را سایز ۴۰ هم دارید؟
06|die Tasche|کیف؛ جیب|die Taschen 👜|Ich habe die Schlüssel in der Tasche.|کلیدها را در کیفم دارم.
06|die Farbe|رنگ|die Farben 🎨|Die Farbe gefällt mir gut.|رنگش را خیلی دوست دارم.
07|die Post|اداره‌ی پست؛ نامه‌ها|– 📮|Wo ist die Post, bitte?|ببخشید، اداره‌ی پست کجاست؟
07|der Brief|نامه|die Briefe ✉️|Haben Sie einen Brief für mich?|نامه‌ای برای من دارید؟
07|die Briefmarke|تمبر|die Briefmarken 📬|Kaufst du bitte Briefmarken bei der Post?|لطفاً از پست تمبر می‌خری؟
07|die Karte|کارت پستال؛ کارت؛ بلیت؛ منو|die Karten 💌|Ich schreibe meinen Bekannten eine Karte aus dem Urlaub.|از تعطیلات برای آشناهایم کارت پستال می‌نویسم.
07|der Absender|فرستنده|die Absender 📤|Da ist ein Brief für dich ohne Absender.|یک نامه‌ی بدون فرستنده برایت آمده.
07|der Empfänger|گیرنده|die Empfänger 📥|Auf dem Brief steht dein Name, also bist du der Empfänger.|اسم تو روی نامه است، پس گیرنده تویی.
07|die Postleitzahl|کد پستی|die Postleitzahlen 🔢|Wie ist Ihre Postleitzahl?|کد پستی‌تان چیست؟
07|schicken|فرستادن|– 📨|Bitte schicken Sie mir eine E-Mail.|لطفاً برایم ایمیل بفرستید.
07|das Telefon|تلفن|die Telefone ☎️|Haben Sie Telefon?|تلفن دارید؟
07|telefonieren|تلفن زدن، تلفنی صحبت کردن|– 📞|Darf ich mal telefonieren?|اجازه هست یک تلفن بزنم؟
07|anrufen (ruft an)|زنگ زدن، تلفن کردن|– 📲|Kann man Sie anrufen?|می‌شود به شما زنگ زد؟
07|der Anruf|تماس تلفنی|die Anrufe 📳|Sie bekommt viele Anrufe auf ihrem Handy.|او روی موبایلش تماس‌های زیادی می‌گیرد.
07|der Anrufbeantworter|پیغام‌گیر|die Anrufbeantworter 📼|Sprechen Sie bitte auf den Anrufbeantworter.|لطفاً روی پیغام‌گیر پیغام بگذارید.
07|das Handy|تلفن همراه، موبایل|die Handys 📱|In der Schule bitte die Handys ausmachen!|در مدرسه لطفاً موبایل‌ها را خاموش کنید!
07|die Vorwahl|پیش‌شماره|die Vorwahlen ☎️|Wie ist die Vorwahl von München?|پیش‌شماره‌ی مونیخ چند است؟
07|besetzt|اشغال|– 🚫|Die Nummer ist immer besetzt.|شماره همیشه اشغال است.
07|das Fax|فکس|die Faxe 📠|Schicken Sie uns einfach ein Fax!|خیلی ساده یک فکس برای ما بفرستید!
07|die E-Mail|ایمیل|die E-Mails 📧|Ich habe Ihre E-Mail nicht bekommen.|ایمیل شما به دستم نرسید.
07|die Bank|بانک؛ نیمکت|die Banken / die Bänke 🏦|Die Bank schließt schon um vier Uhr.|بانک از ساعت چهار تعطیل می‌شود.
07|das Konto|حساب بانکی|die Konten 🏧|Das Geld überweisen wir am ersten März auf Ihr Konto.|پول را اول مارس به حسابتان واریز می‌کنیم.
07|überweisen|واریز کردن، حواله کردن|– 💸|Sie können das Geld auch überweisen.|می‌توانید پول را واریز هم بکنید.
07|der Schalter|باجه|die Schalter 🪟|Gehen Sie bitte zum Schalter drei!|لطفاً به باجه‌ی سه بروید!
07|die Polizei|پلیس|– 🚓|Holen Sie die Polizei!|پلیس را خبر کنید!
07|der Beamte|کارمند دولت، مأمور|die Beamten 👮|Fragen Sie die Beamtin an Schalter acht!|از کارمند باجه‌ی هشت بپرسید!
07|der Ausweis|کارت شناسایی|die Ausweise 🪪|Hier ist mein Ausweis.|این کارت شناسایی من است.
07|die Papiere (Pl.)|مدارک (شناسایی)|– 📑|Haben Sie Ihre Papiere dabei?|مدارکتان همراهتان است؟
07|gültig|معتبر|– ✅|Der Pass ist nicht mehr gültig.|پاسپورت دیگر اعتبار ندارد.
07|die Hilfe|کمک|– 🆘|Hilfe! Bitte helfen Sie mir!|کمک! لطفاً کمکم کنید!
07|die Auskunft|اطلاعات، راهنمایی|die Auskünfte ℹ️|Können Sie mir eine Auskunft geben?|می‌توانید به من اطلاعاتی بدهید؟
07|die Information|اطلاعات؛ باجه‌ی اطلاعات|die Informationen ℹ️|Wenn Sie Fragen haben, gehen Sie zur Information.|اگر سؤالی دارید، به باجه‌ی اطلاعات بروید.
07|der Termin|وقت (ملاقات)، قرار|die Termine 📆|Am besten machen wir sofort einen Termin.|بهتر است همین الان یک وقت بگذاریم.
07|das Formular|فرم|die Formulare 📝|Sie müssen dieses Formular ausfüllen.|باید این فرم را پر کنید.
07|ausfüllen (füllt aus)|پر کردن (فرم)|– ✍️|Füllen Sie bitte dieses Formular aus.|لطفاً این فرم را پر کنید.
07|unterschreiben|امضا کردن|– 🖊️|Wo muss ich unterschreiben?|کجا را باید امضا کنم؟
07|die Unterschrift|امضا|die Unterschriften ✒️|Hier fehlt noch Ihre Unterschrift.|این‌جا هنوز امضای شما نیست.
07|(sich) anmelden (meldet an)|ثبت‌نام کردن|– 🗂️|Wo kann ich mich anmelden?|کجا می‌توانم ثبت‌نام کنم؟
07|die Anmeldung|ثبت‌نام؛ بخش پذیرش|die Anmeldungen 🗃️|Eine Anmeldung für diesen Kurs ist nicht mehr möglich.|ثبت‌نام در این دوره دیگر ممکن نیست.
07|abgeben (gibt ab)|تحویل دادن|– 📥|Ich muss meine Schlüssel abgeben.|باید کلیدهایم را تحویل بدهم.
07|abholen (holt ab)|(از جایی) گرفتن، دنبال کسی رفتن|– 🚗|Wir müssen noch meinen Bruder abholen.|هنوز باید دنبال برادرم برویم.
08|der Kindergarten|مهدکودک|die Kindergärten 🧸|Die kleine Laura geht schon in den Kindergarten.|لائورای کوچولو دیگر مهدکودک می‌رود.
08|die Schule|مدرسه|die Schulen 🏫|Meine Tochter geht schon in die Schule.|دخترم دیگر مدرسه می‌رود.
08|der Schüler|دانش‌آموز|die Schüler 🧑‍🎓|In meinem Kurs sind acht Schülerinnen und fünf Schüler.|در کلاس من هشت دانش‌آموز دختر و پنج پسر هستند.
08|der Lehrer|معلم|die Lehrer 👩‍🏫|Unsere Deutschlehrerin heißt Frau Müller.|اسم معلم آلمانی ما خانم مولر است.
08|die Klasse|کلاس (گروه دانش‌آموزان)؛ درجه|die Klassen 🏫|In unserer Klasse sind fünfundzwanzig Schüler.|در کلاس ما بیست‌وپنج دانش‌آموز هست.
08|der Student|دانشجو|die Studenten 🎓|Ich bin Studentin.|من دانشجو هستم.
08|studieren|در دانشگاه درس خواندن|– 📚|Ich studiere in Mainz.|در ماینتس دانشجو هستم.
08|das Studium|تحصیل دانشگاهی|– 🏛️|Das Studium beginnt im Oktober.|دوره‌ی دانشگاه در اکتبر شروع می‌شود.
08|der Unterricht|درس، کلاس|– 📖|Wir haben Unterricht von 8.00 bis 12.00 Uhr.|از ساعت ۸ تا ۱۲ کلاس داریم.
08|der Kurs|دوره، کلاس|die Kurse 🗓️|Der Deutschkurs geht bis zum Sommer.|کلاس آلمانی تا تابستان ادامه دارد.
08|die Hausaufgabe|تکلیف (شب)|die Hausaufgaben 📝|Kannst du mir bei den Hausaufgaben helfen?|می‌توانی در تکالیف کمکم کنی؟
08|die Gruppe|گروه|die Gruppen 👥|Die erste Gruppe beginnt um 16 Uhr.|گروه اول ساعت ۱۶ شروع می‌کند.
08|lernen|یاد گرفتن، درس خواندن|– 🧠|Wie lange lernen Sie schon Deutsch?|چه مدت است آلمانی یاد می‌گیرید؟
08|die Sprache|زبان|die Sprachen 🗣️|Welche Sprachen sprichst du?|به چه زبان‌هایی صحبت می‌کنی؟
08|sprechen|صحبت کردن|– 💬|Kann ich mit Herrn Klein sprechen?|می‌توانم با آقای کلاین صحبت کنم؟
08|verstehen|فهمیدن|– 💡|Können Sie mich verstehen?|حرفم را می‌فهمید؟
08|das Wort|کلمه، واژه|die Wörter 🔤|Ich kenne das Wort nicht.|این کلمه را نمی‌شناسم.
08|der Buchstabe|حرف (الفبا)|die Buchstaben 🔠|Diesen Buchstaben gibt es in meiner Sprache nicht.|این حرف در زبان من وجود ندارد.
08|buchstabieren|هجی کردن|– 🔡|Bitte buchstabieren Sie Ihren Namen.|لطفاً اسمتان را هجی کنید.
08|der Satz|جمله|die Sätze ✏️|Dieser Satz ist sehr einfach.|این جمله خیلی ساده است.
08|der Text|متن|die Texte 📄|Lesen Sie bitte diesen Text.|لطفاً این متن را بخوانید.
08|das Thema|موضوع|die Themen 🏷️|Wir sprechen heute über das Thema „Essen und Trinken“.|امروز درباره‌ی موضوع «خوردن و نوشیدن» صحبت می‌کنیم.
08|bedeuten|معنی دادن|– ❔|Was bedeutet das Wort?|این کلمه یعنی چه؟
08|erklären|توضیح دادن|– 👩‍🏫|Kannst du mir das erklären?|می‌توانی این را برایم توضیح بدهی؟
08|wiederholen|تکرار کردن|– 🔁|Können Sie das bitte wiederholen?|می‌شود لطفاً تکرار کنید؟
08|der Fehler|اشتباه، غلط|die Fehler ❌|Diesen Fehler mache ich immer.|همیشه این اشتباه را می‌کنم.
08|das Beispiel|مثال|die Beispiele 💡|Kannst du mir ein Beispiel sagen?|می‌توانی یک مثال بزنی؟
08|zum Beispiel (z. B.)|برای مثال|– 👉|Viele meiner Verwandten, z. B. meine beiden Brüder, arbeiten auch hier.|بسیاری از فامیل‌هایم، مثلاً دو برادرم، هم این‌جا کار می‌کنند.
08|die Frage|سؤال، پرسش|die Fragen ❓|Ich habe eine Frage.|یک سؤال دارم.
08|fragen|پرسیدن|– 🙋|Er möchte Sie etwas fragen.|او می‌خواهد چیزی از شما بپرسد.
08|die Antwort|جواب، پاسخ|die Antworten 💬|Er gibt leider keine Antwort.|متأسفانه جواب نمی‌دهد.
08|antworten|جواب دادن|– 🗨️|Er antwortet nicht.|او جواب نمی‌دهد.
08|richtig|درست، صحیح|– ✔️|Das ist richtig.|این درست است.
08|falsch|غلط، نادرست|– ✖️|Das ist falsch.|این غلط است.
08|das Buch|کتاب|die Bücher 📕|Gute Bücher sind oft sehr teuer.|کتاب‌های خوب اغلب خیلی گران‌اند.
08|lesen|خواندن|– 📖|Ich lese ein Buch von García Márquez.|دارم کتابی از گارسیا مارکز می‌خوانم.
08|schreiben|نوشتن|– ✍️|Er schreibt jeden Tag fünfzig E-Mails.|او هر روز پنجاه ایمیل می‌نویسد.
08|der Bleistift|مداد|die Bleistifte ✏️|Hast du einen Bleistift?|مداد داری؟
08|der Kugelschreiber|خودکار|die Kugelschreiber 🖊️|Hast du einen Kugelschreiber für mich?|یک خودکار به من می‌دهی؟
08|das Papier|کاغذ|die Papiere 📃|Hier sind Papier und Bleistift.|این هم کاغذ و مداد.
09|arbeiten|کار کردن|– 👷|Wo arbeiten Sie?|کجا کار می‌کنید؟
09|die Arbeit|کار|die Arbeiten 💼|Mein Bruder sucht Arbeit.|برادرم دنبال کار است.
09|der Beruf|شغل، حرفه|die Berufe 🧑‍🔧|Was sind Sie von Beruf?|شغلتان چیست؟
09|der Job|کار (خودمانی)|die Jobs 🧰|Jenny hat einen neuen Job bei der Post.|جنی در اداره‌ی پست کار تازه‌ای گرفته.
09|die Stelle|جای کار، موقعیت شغلی؛ جا|die Stellen 📌|Ich habe eine neue Stelle.|کار تازه‌ای پیدا کرده‌ام.
09|die Firma|شرکت|die Firmen 🏢|Er arbeitet jetzt bei einer anderen Firma.|او حالا در شرکت دیگری کار می‌کند.
09|der Arbeitsplatz|محل کار؛ شغل|die Arbeitsplätze 🖥️|An meinem Arbeitsplatz fehlt ein Drucker.|سر کارم یک پرینتر کم است.
09|der Chef|رئیس|die Chefs 🧑‍💼|Wir haben eine neue Chefin.|ما یک رئیس (خانم) جدید داریم.
09|der Kollege|همکار|die Kollegen 🤝|Wie heißt die neue Kollegin?|اسم همکار (خانم) جدید چیست؟
09|arbeitslos|بیکار|– 🚫|Es gibt bei uns viele Leute, die schon lange arbeitslos sind.|پیش ما خیلی‌ها مدت‌هاست بیکارند.
09|selbstständig|خویش‌فرما، آزادکار|– 🧑‍💻|Er ist selbstständig.|او برای خودش کار می‌کند.
09|das Praktikum|کارآموزی|die Praktika 🧪|Ich mache ein Praktikum bei Siemens.|در زیمنس کارآموزی می‌کنم.
09|werden|شدن|– 🌱|Mein Sohn will Arzt werden.|پسرم می‌خواهد پزشک شود.
09|verdienen|درآمد داشتن، پول درآوردن|– 💶|Ich verdiene 1.500 Euro im Monat.|ماهی ۱۵۰۰ یورو درآمد دارم.
09|kriegen|گرفتن، دریافت کردن (خودمانی)|– 🤲|Ich kriege 15 Euro in der Stunde für meine Arbeit.|برای کارم ساعتی ۱۵ یورو می‌گیرم.
09|der Computer|کامپیوتر|die Computer 💻|Wann bekommst du deinen neuen Computer?|کی کامپیوتر جدیدت را می‌گیری؟
09|drucken|چاپ کردن، پرینت گرفتن|– 🖨️|Bitte drucke das Formular für mich.|لطفاً فرم را برایم پرینت بگیر.
09|der Drucker|پرینتر، چاپگر|die Drucker 🖨️|Mein Drucker ist kaputt.|پرینترم خراب است.
09|das Gespräch|گفت‌وگو، جلسه|die Gespräche 🗣️|Das Gespräch mit Frau Kunz ist um 14 Uhr.|جلسه با خانم کونتس ساعت ۱۴ است.
09|das Problem|مشکل|die Probleme ⚠️|Mein Problem ist die Sprache.|مشکل من زبان است.
09|die Aufgabe|وظیفه، کار؛ تمرین|die Aufgaben 📋|Das ist eine schwere Aufgabe.|این کار سختی است.
09|die Pause|استراحت، زنگ تفریح|die Pausen ☕|Von 12.00 bis 12.30 Uhr haben wir Mittagspause.|از ساعت ۱۲ تا ۱۲:۳۰ استراحت ناهار داریم.
09|der Urlaub|مرخصی، تعطیلات|die Urlaube 🏖️|Ich nehme im September Urlaub.|در سپتامبر مرخصی می‌گیرم.
09|Feierabend / Feiertag|پایان ساعت کار / روز تعطیل رسمی|– 🎉|Am Montag ist Feiertag.|دوشنبه تعطیل رسمی است.
10|die Freizeit|وقت آزاد، اوقات فراغت|– 🕹️|In meiner Freizeit spiele ich oft Fußball.|در وقت آزادم اغلب فوتبال بازی می‌کنم.
10|das Hobby|سرگرمی|die Hobbys 🎨|Meine Hobbys sind Wandern und Schwimmen.|سرگرمی‌های من کوه‌پیمایی و شنا است.
10|der Sport|ورزش|– 🏃|Ich mache viel Sport.|زیاد ورزش می‌کنم.
10|der Fußball|فوتبال|– ⚽|Spielt ihr gerne Fußball?|فوتبال دوست دارید؟
10|spielen|بازی کردن؛ نواختن|– 🎲|Die Kinder spielen draußen.|بچه‌ها بیرون بازی می‌کنند.
10|gewinnen|بردن، برنده شدن|– 🏆|Wer gewinnt das Spiel?|کی بازی را می‌برد؟
10|schwimmen|شنا کردن|– 🏊|Ich schwimme jeden Tag einen Kilometer.|هر روز یک کیلومتر شنا می‌کنم.
10|das Schwimmbad|استخر|die Schwimmbäder 🏊‍♀️|Kommst du mit ins Schwimmbad?|با من به استخر می‌آیی؟
10|wandern|پیاده‌روی در طبیعت، کوه‌پیمایی|– 🥾|Wir wandern um den Chiemsee.|ما دور دریاچه‌ی کیم پیاده‌روی می‌کنیم.
10|tanzen|رقصیدن|– 💃|Tanzen Sie gern?|رقصیدن دوست دارید؟
10|der Verein|باشگاه، انجمن|die Vereine 🏅|Es gibt einen neuen Sportverein in der Stadt.|در شهر یک باشگاه ورزشی جدید هست.
10|Lieblings- (z. B. Lieblingsfilm)|محبوب، مورد علاقه|– 💖|Mein Lieblingsfilm ist „Schwarze Augen“.|فیلم محبوب من «چشمان سیاه» است.
10|das Kino|سینما|die Kinos 🎬|Wir sehen heute Abend im Kino einen schönen Film.|امشب در سینما یک فیلم قشنگ می‌بینیم.
10|der Film|فیلم|die Filme 🎞️|Ich möchte gern diesen Film sehen.|دوست دارم این فیلم را ببینم.
10|fernsehen (sieht fern)|تلویزیون تماشا کردن|– 📺|Wollen wir heute Abend mal fernsehen?|امشب تلویزیون ببینیم؟
10|hören|شنیدن، گوش دادن|– 🎧|Ich habe das Lied schon mal gehört.|این آهنگ را قبلاً شنیده‌ام.
10|das Lied|آهنگ، ترانه|die Lieder 🎵|Welches ist dein Lieblingslied?|آهنگ محبوبت کدام است؟
10|die CD|سی‌دی|die CDs 💿|Bring bitte deine Lieblings-CD mit.|لطفاً سی‌دی محبوبت را بیاور.
10|die Zeitung|روزنامه|die Zeitungen 📰|Ich lese gern Zeitung.|روزنامه خواندن را دوست دارم.
10|das Internet|اینترنت|– 🌐|Das findest du im Internet.|این را در اینترنت پیدا می‌کنی.
10|anklicken (klickt an)|کلیک کردن روی|– 🖱️|Da musst du dieses Wort anklicken.|آن‌جا باید روی این کلمه کلیک کنی.
10|das Foto|عکس|die Fotos 📷|Darf ich ein Foto machen?|اجازه هست عکس بگیرم؟
10|kulturell|فرهنگی|– 🎭|Ich bin kulturell interessiert. Ich gehe oft ins Museum.|به فرهنگ علاقه دارم. اغلب به موزه می‌روم.
10|der Eintritt|ورود؛ ورودیه|– 🎟️|Der Preis für den Eintritt ist 5 Euro.|قیمت ورودی ۵ یورو است.
10|die Halle|سالن، تالار|die Hallen 🏟️|Wir treffen uns in Halle B.|در سالن B همدیگر را می‌بینیم.
10|die Party|مهمانی، پارتی|die Partys 🥳|Heute Abend machen wir eine Party.|امشب مهمانی می‌گیریم.
10|die Disco|دیسکو|die Discos 🪩|Heute Abend gehen wir in die Disco tanzen.|امشب برای رقص به دیسکو می‌رویم.
10|feiern|جشن گرفتن|– 🎉|Wir feiern heute meinen Geburtstag.|امروز تولدم را جشن می‌گیریم.
10|einladen (lädt ein)|دعوت کردن|– 💌|Darf ich Sie zu einem Kaffee einladen?|اجازه می‌دهید شما را به یک قهوه دعوت کنم؟
10|die Einladung|دعوت، دعوت‌نامه|die Einladungen 📩|Danke für die Einladung!|ممنون بابت دعوت!
10|der Glückwunsch|تبریک|die Glückwünsche 🎊|Herzlichen Glückwunsch zum Geburtstag.|تولدت مبارک.
10|gratulieren|تبریک گفتن|– 👏|Ich gratuliere dir!|به تو تبریک می‌گویم!
10|das Glück|شانس؛ خوشبختی|– 🍀|Viel Glück!|موفق باشی!
10|mitkommen (kommt mit)|همراه آمدن|– 🚶‍♀️|Ich gehe ins Kino. Kommst du mit?|من می‌روم سینما. تو هم می‌آیی؟
10|mitmachen (macht mit)|شرکت کردن، همراهی کردن|– 🙌|Warum macht ihr nicht mit?|چرا شما شرکت نمی‌کنید؟
11|der Kopf|سر|die Köpfe 🧠|Mein Kopf tut weh!|سرم درد می‌کند!
11|das Haar|مو|die Haare 💇|Sie hat lange Haare.|او موهای بلندی دارد.
11|das Auge|چشم|die Augen 👁️|Er hat blaue Augen.|او چشم‌های آبی دارد.
11|der Mund|دهان|die Münder 👄|Öffnen Sie den Mund.|دهانتان را باز کنید.
11|die Hand|دست (کف دست)|die Hände ✋|Er gibt mir die Hand.|او با من دست می‌دهد.
11|der Arm|بازو، دست|die Arme 💪|Mein Arm tut weh.|دستم (بازویم) درد می‌کند.
11|der Bauch|شکم|die Bäuche 🫃|Seit gestern tut mir der Bauch weh.|از دیروز شکمم درد می‌کند.
11|das Bein|پا (ساق پا)|die Beine 🦵|Mein rechtes Bein tut weh.|پای راستم درد می‌کند.
11|der Fuß|پا (کف پا)|die Füße 🦶|Der linke Fuß tut mir weh.|پای چپم درد می‌کند.
11|das Gewicht|وزن|– ⚖️|Bei „Gewicht“ schreibst du: 62 Kilo.|در قسمت «وزن» می‌نویسی: ۶۲ کیلو.
11|normal|عادی، طبیعی|– 👌|75 kg. Sein Gewicht ist normal.|۷۵ کیلو. وزنش طبیعی است.
11|krank|بیمار، مریض|– 🤒|Ich kann heute nicht zur Arbeit kommen, ich bin krank.|امروز نمی‌توانم سر کار بیایم، مریضم.
11|weh tun (tut weh)|درد کردن|– 🤕|Ich muss zum Arzt. Mein Bein tut weh.|باید بروم دکتر. پایم درد می‌کند.
11|das Fieber|تب|– 🌡️|Mein Mann hat noch immer Fieber.|شوهرم هنوز تب دارد.
11|fehlen|کم بودن؛ غایب بودن؛ (Was fehlt Ihnen? = چه‌تان است؟)|– ❓|Was fehlt Ihnen?|چه مشکلی دارید؟ (کجایتان درد می‌کند؟)
11|schlecht|بد؛ (Mir ist schlecht = حالت تهوع دارم)|– 🤢|Mir ist schlecht!|حالم بد است! (حالت تهوع دارم)
11|müde|خسته؛ خواب‌آلود|– 🥱|Ich bin müde. Ich gehe schlafen.|خسته‌ام. می‌روم بخوابم.
11|besser|بهتر|– 📈|Es geht mir schon besser.|حالم دیگر بهتر است.
11|der Arzt|پزشک، دکتر|die Ärzte 🧑‍⚕️|Morgen habe ich einen Termin bei meiner Ärztin.|فردا پیش دکترم (خانم) وقت دارم.
11|der Doktor|دکتر|die Doktoren 🩺|Meine Tochter ist krank. Wir gehen zum Doktor.|دخترم مریض است. پیش دکتر می‌رویم.
11|die Praxis|مطب|die Praxen 🏥|Die Praxis ist ab acht Uhr geöffnet.|مطب از ساعت هشت باز است.
11|bekommen|گرفتن، دریافت کردن|– 💊|Dieses Medikament bekommen Sie in der Apotheke.|این دارو را در داروخانه می‌گیرید.
12|eins|یک|– 1️⃣|1 = eins|۱ = یک
12|zwei|دو|– 2️⃣|2 = zwei|۲ = دو
12|drei|سه|– 3️⃣|3 = drei|۳ = سه
12|vier|چهار|– 4️⃣|4 = vier|۴ = چهار
12|fünf|پنج|– 5️⃣|5 = fünf|۵ = پنج
12|sechs|شش|– 6️⃣|6 = sechs|۶ = شش
12|sieben|هفت|– 7️⃣|7 = sieben|۷ = هفت
12|acht|هشت|– 8️⃣|8 = acht|۸ = هشت
12|neun|نه|– 9️⃣|9 = neun|۹ = نه
12|zehn|ده|– 🔟|10 = zehn|۱۰ = ده
12|elf|یازده|– 🔢|11 = elf|۱۱ = یازده
12|zwölf|دوازده|– 🔢|12 = zwölf|۱۲ = دوازده
12|dreizehn … neunzehn|سیزده … نوزده|– 🔢|13 = dreizehn, 16 = sechzehn, 17 = siebzehn|۱۳ = سیزده، ۱۶ = شانزده، ۱۷ = هفده
12|zwanzig|بیست|– 🔢|20 = zwanzig|۲۰ = بیست
12|einundzwanzig|بیست‌ویک (یکان اول، بعد دهگان!)|– 🔢|21 = einundzwanzig|۲۱ = بیست‌ویک
12|dreißig, vierzig, fünfzig|سی، چهل، پنجاه|– 🔢|30 = dreißig, 40 = vierzig, 50 = fünfzig|۳۰، ۴۰، ۵۰
12|sechzig, siebzig, achtzig, neunzig|شصت، هفتاد، هشتاد، نود|– 🔢|60 = sechzig, 70 = siebzig|۶۰ = شصت، ۷۰ = هفتاد
12|(ein)hundert|صد|– 💯|100 = hundert, 101 = hunderteins, 200 = zweihundert|۱۰۰ = صد، ۱۰۱ = صدویک، ۲۰۰ = دویست
12|(ein)tausend|هزار|– 🔢|1.000 = tausend|۱۰۰۰ = هزار
12|eine Million|میلیون|die Millionen 🔢|1.000.000 = eine Million|یک میلیون
12|eine Milliarde|میلیارد|die Milliarden 🔢|1.000.000.000 = eine Milliarde|یک میلیارد
12|der/die/das erste|اول، اولین|– 🥇|Morgen ist der erste Kurstag.|فردا اولین روز کلاس است.
12|zweite, dritte, vierte …|دوم، سوم، چهارم …|– 🥈|Er wohnt im zweiten Stock.|او در طبقه‌ی دوم زندگی می‌کند.
12|ein halb|یک‌دوم، نیم|– ½|1/2 = ein halb|۱/۲ = یک‌دوم
12|ein Viertel|یک‌چهارم، ربع|– ¼|1/4 = ein Viertel|۱/۴ = یک‌چهارم
12|neunzehnhundertneunundneunzig|سال ۱۹۹۹ (به‌صورت «نوزده‌صد و ...»)|– 📆|1999 = neunzehnhundertneunundneunzig; 2014 = zweitausendvierzehn|۱۹۹۹ و ۲۰۱۴
12|der erste März|اول مارس|– 🗓️|Heute ist der 1. März = der erste März / der erste Dritte.|امروز اول مارس است.
12|Berlin, 12. April 2002|برلین، ۱۲ آوریل ۲۰۰۲|– ✉️|Berlin, zwölfter Vierter zweitausendzwei|برلین، دوازدهم ماه چهارم، دوهزار و دو
12|das Datum|تاریخ|die Daten 📅|Bitte schreiben Sie noch das Datum auf das Formular.|لطفاً تاریخ را هم روی فرم بنویسید.
12|die Uhr|ساعت (وسیله)؛ ساعت (وقت)|die Uhren 🕐|Es ist vier Uhr.|ساعت چهار است.
12|7.15 Uhr = sieben Uhr fünfzehn|ساعت ۷:۱۵ (رسمی)|– 🕖|Der Zug fährt um 7.15 Uhr.|قطار ساعت ۷:۱۵ حرکت می‌کند.
12|13.17 Uhr = dreizehn Uhr siebzehn|ساعت ۱۳:۱۷ (رسمی)|– 🕐|0.03 Uhr = null Uhr drei; 24.00 Uhr = vierundzwanzig Uhr|۰:۰۳ و ۲۴:۰۰
12|ein Uhr|ساعت یک (محاوره)|– 🕐|Es ist ein Uhr.|ساعت یک است.
12|fünf (Minuten) vor/nach eins|پنج دقیقه به یک / یک و پنج دقیقه|– 🕐|Es ist fünf nach eins.|ساعت یک و پنج دقیقه است.
12|Viertel vor/nach zwei|یک ربع به دو / دو و ربع|– 🕑|Es ist Viertel nach zwei.|ساعت دو و ربع است.
12|halb drei|دو و نیم (!نه سه و نیم)|– 🕝|Es ist halb drei.|ساعت دو و نیم است.
12|die Sekunde|ثانیه|die Sekunden ⏱️|Eine Minute hat 60 Sekunden.|هر دقیقه ۶۰ ثانیه است.
12|die Minute|دقیقه|die Minuten ⏲️|Wir warten noch fünf Minuten.|پنج دقیقه‌ی دیگر صبر می‌کنیم.
12|die Stunde|ساعت (مدت زمان)|die Stunden 🕰️|Ich bin in einer Stunde zurück.|یک ساعت دیگر برمی‌گردم.
12|der Tag|روز|die Tage 📆|Heute ist ein schöner Tag.|امروز روز قشنگی است.
12|die Woche|هفته|die Wochen 🗓️|Sehen wir uns nächste Woche?|هفته‌ی بعد همدیگر را می‌بینیم؟
12|der Monat|ماه|die Monate 📅|Nächsten Monat ziehen wir um.|ماه بعد اسباب‌کشی می‌کنیم.
12|das Jahr|سال|die Jahre 🎆|Ich wohne seit drei Jahren in Köln.|سه سال است که در کلن زندگی می‌کنم.
12|die Zeit|وقت، زمان|die Zeiten ⌛|Ich habe heute keine Zeit.|امروز وقت ندارم.
12|zurzeit|در حال حاضر، فعلاً|– ⏳|Zurzeit habe ich sehr viel zu tun.|فعلاً خیلی کار دارم.
12|der Wochentag|روز هفته|die Wochentage 📅|Welcher Wochentag ist heute?|امروز چه روزی است؟
12|der Montag|دوشنبه|die Montage 1️⃣|Am Montag ist Feiertag.|دوشنبه تعطیل رسمی است.
12|der Dienstag|سه‌شنبه|die Dienstage 2️⃣|Meine Schwester kommt am Dienstag.|خواهرم سه‌شنبه می‌آید.
12|der Mittwoch|چهارشنبه|die Mittwoche 3️⃣|Am Mittwoch habe ich Unterricht.|چهارشنبه کلاس دارم.
12|der Donnerstag|پنجشنبه|die Donnerstage 4️⃣|Am Donnerstag arbeite ich.|پنجشنبه کار می‌کنم.
12|der Freitag|جمعه (روز کاری در آلمان!)|die Freitage 5️⃣|Wir treffen uns immer freitags.|ما همیشه جمعه‌ها همدیگر را می‌بینیم.
12|der Samstag / der Sonnabend|شنبه|die Samstage 6️⃣|Die Bank hat am Samstag geschlossen.|بانک شنبه تعطیل است.
12|der Sonntag|یکشنبه|die Sonntage 7️⃣|Am Sonntag frühstücke ich gern im Bett.|یکشنبه‌ها دوست دارم در رختخواب صبحانه بخورم.
12|das Wochenende / am Wochenende|آخر هفته|die Wochenenden 🛋️|Am Wochenende haben wir Gäste.|آخر هفته مهمان داریم.
12|der Morgen|صبح|die Morgen 🌅|Guten Morgen!|صبح بخیر!
12|der Vormittag|پیش از ظهر|die Vormittage 🌤️|Am Vormittag bin ich im Kurs.|پیش از ظهر سر کلاسم.
12|der Mittag|ظهر|die Mittage 🌞|Wir essen zu Mittag.|ناهار می‌خوریم.
12|der Nachmittag|بعدازظهر|die Nachmittage 🌇|Am Nachmittag habe ich Zeit.|بعدازظهر وقت دارم.
12|der Abend|عصر، شب (اول شب)|die Abende 🌆|Guten Abend!|عصر بخیر! / شب بخیر (هنگام دیدار)!
12|die Nacht|شب|die Nächte 🌃|Gute Nacht!|شب بخیر! (هنگام خواب)
12|der Januar, der Februar, der März|ژانویه، فوریه، مارس|– ❄️|Im Januar ist es kalt.|در ژانویه هوا سرد است.
12|der April, der Mai, der Juni|آوریل، مه، ژوئن|– 🌷|Mein Geburtstag ist im Mai.|تولد من در ماه مه است.
12|der Juli, der August, der September|ژوئیه، اوت، سپتامبر|– ☀️|Ich nehme im September Urlaub.|در سپتامبر مرخصی می‌گیرم.
12|der Oktober, der November, der Dezember|اکتبر، نوامبر، دسامبر|– 🍂|Das Studium beginnt im Oktober.|دوره‌ی دانشگاه در اکتبر شروع می‌شود.
12|der Frühling / das Frühjahr|بهار|– 🌸|Im Frühling ist es schön.|بهار هوا خوب است.
12|der Sommer|تابستان|die Sommer 🏖️|Im Sommer ist das Obst billig.|تابستان میوه ارزان است.
12|der Herbst|پاییز|die Herbste 🍁|Im Herbst regnet es viel.|پاییز زیاد باران می‌بارد.
12|der Winter|زمستان|die Winter ☃️|Im Winter ist es kalt.|زمستان هوا سرد است.
12|der Euro / der Cent|یورو / سنت (۱ یورو = ۱۰۰ سنت)|– 💶|Das kostet 5 Euro 95.|این ۵ یورو و ۹۵ سنت است.
12|der Meter (m), der Zentimeter (cm)|متر، سانتی‌متر|– 📏|1,15 m = ein Meter fünfzehn|۱/۱۵ متر = یک متر و پانزده
12|der Kilometer (km)|کیلومتر|– 🛣️|200 km = zweihundert Kilometer|۲۰۰ کیلومتر
12|der Quadratmeter (m²)|متر مربع|– ⬛|Die Wohnung hat 60 Quadratmeter.|آپارتمان ۶۰ متر مربع است.
12|ein Grad unter Null / vier Grad über Null|یک درجه زیر صفر / چهار درجه بالای صفر|– 🌡️|– 1° = minus ein Grad; + 4° = plus vier Grad|منفی یک درجه؛ مثبت چهار درجه
12|das Prozent (%)|درصد|– ％|1 % = ein Prozent|یک درصد
12|der Liter (l)|لیتر|– 🥛|Ein Liter Milch, bitte.|یک لیتر شیر، لطفاً.
12|das Gramm (g)|گرم|– ⚖️|100 Gramm Schinken, bitte.|صد گرم ژامبون، لطفاً.
12|das Pfund (= 500 g)|نیم کیلو (۵۰۰ گرم)|– ⚖️|Ein Pfund Äpfel bitte.|نیم کیلو سیب، لطفاً.
12|das Kilo(gramm) (kg)|کیلو(گرم)|– 🏋️|Ein Kilo Birnen, bitte!|یک کیلو گلابی، لطفاً!
12|Deutschland|آلمان|– 🇩🇪|Ich lebe in Deutschland.|من در آلمان زندگی می‌کنم.
12|der/die Deutsche (ein Deutscher, eine Deutsche)|آلمانی (شخص)|die Deutschen 🇩🇪|Mein Mann ist Deutscher.|شوهرم آلمانی است.
12|deutsch / Deutsch|آلمانی (صفت / زبان)|– 🇩🇪|Wie heißt das auf Deutsch?|این به آلمانی چه می‌شود؟
12|Europa / der Europäer / europäisch|اروپا / اروپایی|– 🇪🇺|Deutschland liegt in Europa.|آلمان در اروپاست.
12|die Türkei / der Türke, die Türkin / türkisch|ترکیه / ترک / ترکی|die Türken, die Türkinnen 🇹🇷|Er kommt aus der Türkei.|او اهل ترکیه است.
12|Finnland / der Finne, die Finnin / finnisch|فنلاند / فنلاندی|die Finnen, die Finninnen 🇫🇮|Sie ist Finnin.|او فنلاندی است.
12|Mexiko / der Mexikaner, die Mexikanerin / mexikanisch|مکزیک / مکزیکی|die Mexikaner, die Mexikanerinnen 🇲🇽|Er ist Mexikaner.|او مکزیکی است.
12|der Iran / der Iraner, die Iranerin / iranisch|ایران / ایرانی (نمونه‌ی اضافه برای کلاس)|die Iraner, die Iranerinnen 🇮🇷|Ich komme aus dem Iran.|من اهل ایران هستم.
12|schwarz|سیاه|– ⚫|Die Jacke ist schwarz.|کاپشن سیاه است.
12|weiß|سفید|– ⚪|Haben Sie auch Weißbrot?|نان سفید هم دارید؟
12|grau|خاکستری|– 🩶|Mein Auto ist grau.|ماشینم خاکستری است.
12|rot|قرمز|– 🔴|Die Tomate ist rot.|گوجه قرمز است.
12|blau|آبی|– 🔵|Er hat blaue Augen.|او چشم‌های آبی دارد.
12|gelb|زرد|– 🟡|Die Banane ist gelb.|موز زرد است.
12|grün|سبز|– 🟢|Die Tomate ist noch grün.|گوجه هنوز سبز است.
12|braun|قهوه‌ای|– 🟤|Sie hat braune Haare.|او موهای قهوه‌ای دارد.
12|der Norden|شمال|– ⬆️|Hamburg liegt im Norden.|هامبورگ در شمال است.
12|der Süden|جنوب|– ⬇️|München liegt im Süden.|مونیخ در جنوب است.
12|der Westen|غرب|– ⬅️|Köln liegt im Westen.|کلن در غرب است.
12|der Osten|شرق|– ➡️|Der Wind kommt aus Osten.|باد از شرق می‌وزد.
13|können (kann)|توانستن؛ بلد بودن|– 💪|Ich kann Deutsch und Russisch.|من آلمانی و روسی بلدم.
13|müssen (muss)|مجبور بودن، باید|– ❗|Ich muss jeden Tag von 8 Uhr bis 18 Uhr arbeiten.|هر روز باید از ساعت ۸ تا ۱۸ کار کنم.
13|dürfen (darf)|اجازه داشتن|– ✅|Sie dürfen hier nicht rauchen.|این‌جا اجازه ندارید سیگار بکشید.
13|sollen (soll)|قرار بودن، باید (به خواست دیگری)|– 👉|Soll ich kommen?|بیایم؟ (می‌خواهی بیایم؟)
13|wollen (will)|خواستن، قصد داشتن|– 🎯|Wollen Sie einen Kaffee trinken?|می‌خواهید قهوه بنوشید؟
13|möchten (möchte)|میل داشتن، دلم می‌خواهد (مؤدبانه)|– 🙏|Was möchten Sie trinken?|چه میل دارید بنوشید؟
13|mögen (mag)|دوست داشتن|– 😍|Magst du Kaffee oder Tee?|قهوه دوست داری یا چای؟
13|sein (ist)|بودن|– 🟰|Ich bin dreiundzwanzig.|من بیست‌وسه ساله‌ام.
13|haben (hat)|داشتن|– 🤲|Ich habe ein neues Auto.|من یک ماشین نو دارم.
13|machen|انجام دادن، درست کردن|– 🛠️|Was machst du heute Abend?|امشب چه کار می‌کنی؟
13|tun|کردن، انجام دادن|– ⚙️|Ich habe noch etwas zu tun.|هنوز کاری برای انجام دادن دارم.
13|geben (gibt)|دادن؛ (es gibt = وجود دارد)|– 🎁|Es gibt keine Karten mehr.|دیگر بلیت نیست.
13|nehmen (nimmt)|گرفتن، برداشتن؛ (وسیله) سوار شدن|– ✊|Ich nehme den Bus.|با اتوبوس می‌روم.
13|gehen|رفتن؛ (Wie geht’s? = حالت چطور است؟)|– 🚶|Ich muss zum Arzt gehen.|باید بروم دکتر.
13|bringen|آوردن؛ بردن|– 📦|Bringen Sie mir bitte noch einen Kaffee!|لطفاً یک قهوه‌ی دیگر برایم بیاورید!
13|holen|آوردن، رفتن و آوردن|– 🫴|Ich hole zwei Flaschen Wasser aus der Küche.|دو بطری آب از آشپزخانه می‌آورم.
13|finden|پیدا کردن؛ (به نظرم ... است)|– 🔍|Wir müssen den Schlüssel finden.|باید کلید را پیدا کنیم.
13|suchen|گشتن، دنبال (چیزی) بودن|– 🔎|Suchst du etwas?|دنبال چیزی می‌گردی؟
13|brauchen|لازم داشتن، احتیاج داشتن|– 🧺|Brauchst du die Zeitung noch?|هنوز روزنامه را لازم داری؟
13|benutzen|استفاده کردن|– 🛗|Die Aufzüge bitte nicht benutzen!|لطفاً از آسانسورها استفاده نکنید!
13|sagen|گفتن|– 🗨️|Sag mal, wie geht es dir denn?|بگو ببینم، حالت چطور است؟
13|erzählen|تعریف کردن، حکایت کردن|– 📖|Wir müssen euch etwas erzählen!|باید چیزی برایتان تعریف کنیم!
13|wissen (weiß)|دانستن|– 🧠|Weißt du, wie er heißt?|می‌دانی اسمش چیست؟
13|glauben|فکر کردن، باور کردن|– 🤔|Ich glaube, er kommt gleich.|فکر می‌کنم الان می‌آید.
13|sehen (sieht)|دیدن|– 👀|Ich kann dich nicht sehen.|نمی‌توانم تو را ببینم.
13|helfen (hilft)|کمک کردن|– 🤝|Können Sie mir helfen, bitte?|می‌شود لطفاً به من کمک کنید؟
13|danken|تشکر کردن|– 🙏|Ich danke Ihnen für die Einladung.|بابت دعوت از شما تشکر می‌کنم.
13|bitten|خواهش کردن، درخواست کردن|– 🙇|Darf ich Sie um etwas bitten?|می‌توانم از شما خواهشی بکنم؟
13|entschuldigen|بخشیدن؛ (sich) عذرخواهی کردن|– 🙇‍♀️|Entschuldigen Sie bitte!|ببخشید!
13|gefallen (gefällt)|خوش آمدن، پسندیدن|– 👍|Das gefällt mir.|از این خوشم می‌آید.
13|gehören|تعلق داشتن، مال کسی بودن|– 🏷️|Wem gehört das?|این مال کیست؟
13|(sich) freuen|خوشحال شدن؛ (sich freuen auf = منتظر چیزی بودن)|– 😃|Ich freue mich auf den Urlaub.|بی‌صبرانه منتظر تعطیلاتم.
13|lachen|خندیدن|– 😂|Die Kinder lachen viel.|بچه‌ها زیاد می‌خندند.
13|sich kümmern (um)|مراقبت کردن، رسیدگی کردن|– 🤱|Jede Mutter kümmert sich um ihre kleinen Kinder.|هر مادری از بچه‌های کوچکش مراقبت می‌کند.
13|erlauben|اجازه دادن|– 🆗|Rauchen ist hier nicht erlaubt.|سیگار کشیدن این‌جا مجاز نیست.
13|stehen|ایستادن؛ (نوشته) بودن|– 🧍|Der Bus steht schon an der Haltestelle.|اتوبوس دیگر در ایستگاه ایستاده است.
13|liegen|دراز کشیدن؛ قرار داشتن|– 🛌|Frankfurt liegt am Main.|فرانکفورت کنار رود ماین قرار دارد.
13|sitzen|نشستن (نشسته بودن)|– 🪑|Wo sitzen Sie?|کجا نشسته‌اید؟
13|legen|(خوابیده) گذاشتن|– 📥|Legen Sie das Buch auf den Tisch.|کتاب را روی میز بگذارید.
13|stellen|(ایستاده) گذاشتن|– 📤|Stell die Tasche rechts in die Ecke!|کیف را سمت راست در گوشه بگذار!
13|bleiben|ماندن|– ⏸️|Ich bleibe heute zu Hause.|امروز خانه می‌مانم.
13|warten (auf)|منتظر ماندن|– ⌛|Können Sie ein paar Minuten warten?|می‌توانید چند دقیقه صبر کنید؟
13|weg sein (ist weg)|رفته بودن، نبودن|– 💨|Herr Meier ist schon weg.|آقای مایر دیگر رفته است.
13|drücken|فشار دادن|– 👆|Drück hier, dann geht der Computer an.|این‌جا را فشار بده، کامپیوتر روشن می‌شود.
13|anfangen (fängt an)|شروع کردن، شروع شدن|– ▶️|Der Unterricht fängt gleich an.|کلاس الان شروع می‌شود.
13|beginnen|شروع شدن، شروع کردن|– 🚀|Das Spiel beginnt um 15.30 Uhr.|بازی ساعت ۱۵:۳۰ شروع می‌شود.
13|aufhören (hört auf)|تمام شدن، دست کشیدن|– ⏹️|Der Kurs hört in einer Woche auf.|کلاس یک هفته‌ی دیگر تمام می‌شود.
13|enden|تمام شدن، به پایان رسیدن|– 🏁|Die Straße endet hier.|خیابان این‌جا تمام می‌شود.
13|dauern|طول کشیدن|– ⏱️|Wie lange dauert der Film?|فیلم چقدر طول می‌کشد؟
13|mitbringen (bringt mit)|با خود آوردن|– 🎒|Soll ich dir was mitbringen?|برایت چیزی بیاورم؟
13|mitnehmen (nimmt mit)|با خود بردن|– 🧳|Nehmen wir meine Schwester ins Kino mit?|خواهرم را با خودمان به سینما ببریم؟
14|wer|چه کسی، کی|– 🧑|Wer ist das?|این کیست؟
14|was|چه، چه چیزی|– ❓|Was ist das?|این چیست؟
14|wann|کی (چه وقت)|– ⏰|Wann bist du fertig?|کی کارت تمام می‌شود؟
14|wo|کجا|– 📍|Wo ist die Post?|اداره‌ی پست کجاست؟
14|woher|از کجا|– ↩️|Woher kommen Sie?|اهل کجا هستید؟
14|wohin|به کجا|– ↪️|Wohin fährt dieser Bus?|این اتوبوس کجا می‌رود؟
14|wie|چطور، چگونه؛ مثلِ|– 🤷|Wie heißt du?|اسمت چیست؟
14|warum|چرا|– 🤔|Warum kommt er nicht?|چرا نمی‌آید؟
14|wie viel|چقدر، چند تا|– 🔢|Wie viel Milch nehmen Sie?|چقدر شیر برمی‌دارید؟
14|welch- (welcher, welche, welches)|کدام|– ☝️|Welches Buch möchtest du?|کدام کتاب را می‌خواهی؟
14|was für ein-|چه جور، چه نوع|– 🎨|Was für eine Farbe möchten Sie?|چه رنگی می‌خواهید؟
14|ja|بله|– 👍|Sind Sie Herr Watanabe? – Ja.|شما آقای واتانابه هستید؟ – بله.
14|nein|نه، خیر|– 👎|Fährst du auch nach München? – Nein, ich habe keine Zeit.|تو هم به مونیخ می‌روی؟ – نه، وقت ندارم.
14|nicht|نَ‌ (نفی فعل و صفت)|– 🚫|Das stimmt nicht.|این درست نیست.
14|nichts|هیچ چیز|– 🈳|Das macht nichts.|اشکالی ندارد.
14|kein-|هیچ، نَ‌ (نفی اسم)|– ⛔|Es gibt keine Eintrittskarten mehr.|دیگر بلیت ورودی نیست.
14|gut|خوب|– 👍|Das finde ich gut.|به نظرم خوب است.
14|schön|زیبا، قشنگ|– 🌷|Das ist sehr schön.|این خیلی قشنگ است.
14|neu|نو، جدید|– 🆕|Wir haben eine neue Wohnung.|ما یک آپارتمان جدید داریم.
14|schnell|سریع، تند|– ⚡|Er fährt schnell.|او تند رانندگی می‌کند.
14|langsam|آهسته، کند|– 🐢|Könnten Sie bitte etwas langsamer sprechen?|ممکن است لطفاً کمی آهسته‌تر صحبت کنید؟
14|laut|بلند (صدا)، پرسروصدا|– 📢|Nicht so laut! Das Baby schläft.|این‌قدر بلند نه! بچه خوابیده.
14|leise|آهسته، بی‌صدا|– 🤫|Seid leise. Die anderen schlafen schon.|ساکت باشید. بقیه خوابیده‌اند.
14|leicht|سبک؛ آسان|– 🪶|Deutsch ist nicht leicht.|آلمانی آسان نیست.
14|schwer|سنگین؛ سخت|– 🏋️|Ist Ihr Gepäck sehr schwer?|بارتان خیلی سنگین است؟
14|einfach|ساده، آسان؛ (بلیت) یک‌طرفه|– ✅|Die Prüfung ist ganz einfach.|امتحان خیلی ساده است.
14|wichtig|مهم|– ⭐|Dieses Formular ist sehr wichtig.|این فرم خیلی مهم است.
14|möglich|ممکن|– 🔓|Mit dieser Fahrkarte ist die Fahrt ab 9 Uhr möglich.|با این بلیت سفر از ساعت ۹ ممکن است.
14|frei|آزاد، خالی؛ مجانی|– 🆓|Ist der Platz noch frei?|این جا هنوز خالی است؟
14|fertig|آماده؛ تمام|– 🏁|Bist du fertig?|کارت تمام شد؟ / آماده‌ای؟
14|eilig|عجله‌ای؛ (es eilig haben = عجله داشتن)|– 🏃‍♂️|Hast du es eilig?|عجله داری؟
14|pünktlich|سر وقت، وقت‌شناس|– 🕗|Herr Müller ist immer pünktlich.|آقای مولر همیشه سر وقت است.
14|klar|روشن، واضح؛ البته!|– 👌|Kommst du mit? – Klar!|می‌آیی؟ – البته!
14|automatisch|خودکار|– 🤖|Du musst nichts machen. Das geht automatisch.|لازم نیست کاری بکنی. خودکار انجام می‌شود.
14|verboten|ممنوع|– ⛔|Hier ist Rauchen verboten.|سیگار کشیدن این‌جا ممنوع است.
14|best- (am besten)|بهترین؛ (am besten = بهتر است)|– 🥇|Am besten treffen wir uns morgen.|بهتر است فردا همدیگر را ببینیم.
14|heute|امروز|– 📅|Heute ist ein schöner Tag.|امروز روز قشنگی است.
14|morgen|فردا|– ➡️|Morgen beginnt die Schule um 10 Uhr.|فردا مدرسه ساعت ۱۰ شروع می‌شود.
14|gestern|دیروز|– ⬅️|Gestern war ich krank.|دیروز مریض بودم.
14|jetzt|حالا، الان|– ⏱️|Jetzt machen wir eine Pause.|حالا استراحت می‌کنیم.
14|bald|به‌زودی|– 🔜|Ich komme bald.|به‌زودی می‌آیم.
14|gleich|الان، همین حالا؛ یکسان|– ⚡|Ich komme gleich.|الان می‌آیم.
14|sofort|فوراً|– 🚨|Bitte antworten Sie sofort.|لطفاً فوراً جواب بدهید.
14|gerade|همین الان، درست در همین لحظه|– 🎯|Da kommt er ja gerade.|ببین، همین الان دارد می‌آید.
14|früher|قبلاً، در گذشته|– 🕰️|Früher waren wir oft zusammen im Kino.|قبلاً اغلب با هم سینما می‌رفتیم.
14|später|بعداً|– ⏭️|Das können wir später machen.|این را می‌توانیم بعداً انجام بدهیم.
14|spät|دیر|– 🌙|Es ist schon spät, ich muss gehen.|دیگر دیر است، باید بروم.
14|lange|مدت زیاد، طولانی|– ⏳|Wie lange fährt der Zug von Hamburg nach Berlin?|سفر با قطار از هامبورگ تا برلین چقدر طول می‌کشد؟
14|einmal|یک بار|– 1️⃣|Diese Prüfung mache ich nicht noch einmal.|این امتحان را دوباره نمی‌دهم.
14|immer|همیشه|– 🔁|Frau Bast kommt immer zu spät.|خانم باست همیشه دیر می‌آید.
14|oft|اغلب، زیاد|– 🔂|Petra treffe ich oft.|پترا را اغلب می‌بینم.
14|nie|هرگز|– 🚫|Er kommt nie pünktlich.|او هرگز سر وقت نمی‌آید.
14|schon|دیگر، تا حالا، قبلاً|– ✔️|Ist das Essen schon fertig?|غذا دیگر آماده است؟
14|noch|هنوز؛ باز هم|– ➕|Wir warten noch fünf Minuten.|پنج دقیقه‌ی دیگر هم صبر می‌کنیم.
14|sehr|خیلی|– 💯|Das ist sehr schwer.|این خیلی سخت است.
14|viel|زیاد|– 📚|Hier regnet es viel.|این‌جا زیاد باران می‌بارد.
14|wenig|کم|– 🤏|Ich habe leider nur wenig verstanden.|متأسفانه فقط کمی فهمیدم.
14|mehr|بیشتر|– ➕|Dieses Auto kostet 1.000 Euro mehr als das andere.|این ماشین ۱۰۰۰ یورو از آن یکی گران‌تر است.
14|ein bisschen|کمی، یک کم|– 🤏|Ich spreche ein bisschen Deutsch.|کمی آلمانی صحبت می‌کنم.
14|nur|فقط|– 1️⃣|Ich möchte nur ein Glas Wasser.|فقط یک لیوان آب می‌خواهم.
14|auch|هم، همچنین|– ➕|Ich bin auch Spanier.|من هم اسپانیایی هستم.
14|allein|تنها|– 🧍|Er kommt allein.|او تنها می‌آید.
14|gern(e)|با کمال میل؛ (+ فعل) دوست داشتن|– 😊|Ich gehe gerne einkaufen.|خرید رفتن را دوست دارم.
14|lieber|ترجیحاً|– 💕|Sie fährt lieber mit der Bahn.|او ترجیح می‌دهد با قطار برود.
14|leider|متأسفانه|– 😔|Leider kann ich nicht kommen.|متأسفانه نمی‌توانم بیایم.
14|vielleicht|شاید|– 🤷‍♀️|Ich komme vielleicht mit dem Bus.|شاید با اتوبوس بیایم.
14|so|این‌طور؛ این‌قدر|– 👉|Fahren Sie bitte nicht so schnell!|لطفاً این‌قدر تند نرانید!
14|hier|این‌جا|– 📍|Hier wohne ich.|من این‌جا زندگی می‌کنم.
14|da|آن‌جا؛ حاضر|– 👉|Ist Herr Klein schon da?|آقای کلاین آمده است؟
14|dort (dorther, dorthin)|آن‌جا|– 🗺️|Dort ist unser Haus.|خانه‌ی ما آن‌جاست.
14|weiter|جلوتر، ادامه|– ⏩|Der Bus fährt nicht weiter.|اتوبوس دیگر جلوتر نمی‌رود.
14|zurück|برگشت، بازگشت|– 🔙|Wann kommst du zurück?|کی برمی‌گردی؟
15|in|در، داخلِ؛ (زمان) تا … دیگر|– 📥|Ich wohne in Wiesbaden.|من در ویسبادن زندگی می‌کنم.
15|an|کنارِ، روی (سطح عمودی)؛ (روز) در|– 📌|Wir treffen uns am Bahnhof.|در ایستگاه قطار همدیگر را می‌بینیم.
15|auf|روی|– 🔝|Die Kinder spielen auf der Straße.|بچه‌ها در خیابان بازی می‌کنند.
15|bei|پیشِ، نزدیکِ؛ (محل کار) در|– 🏠|Ich wohne bei meinen Eltern.|پیش پدر و مادرم زندگی می‌کنم.
15|über|بالایِ، از روی؛ درباره‌ی؛ بیش از|– ⤴️|Er wohnt im zweiten Stock über Familie Meier.|او در طبقه‌ی دوم، بالای خانواده‌ی مایر زندگی می‌کند.
15|unter|زیرِ|– ⤵️|Unter uns wohnt eine Familie mit drei Kindern.|زیر ما یک خانواده با سه بچه زندگی می‌کند.
15|vor|جلویِ؛ (زمان) پیش، قبل از|– ⏮️|Das Auto steht vor der Tür.|ماشین جلوی در است.
15|zwischen|بینِ|– ↔️|Heidelberg liegt zwischen Frankfurt und Stuttgart.|هایدلبرگ بین فرانکفورت و اشتوتگارت است.
15|daneben|کنارش، بغلش|– ⬌|Du kennst doch die Post. Daneben ist die Bank.|پست را که می‌شناسی. بانک کنارش است.
15|die Mitte|وسط، مرکز|– 🎯|Der Lehrer steht in der Mitte des Klassenzimmers.|معلم وسط کلاس ایستاده است.
15|der Platz|جا، صندلی؛ میدان|die Plätze 🪑|Bitte nehmen Sie Platz!|لطفاً بنشینید!
15|nach|به (شهر/کشور)؛ بعد از|– ➡️|Ich fliege nach München.|به مونیخ پرواز می‌کنم.
15|zu|به (سمتِ کسی/جایی)|– 🎯|Der Bus fährt zum Bahnhof.|اتوبوس به ایستگاه قطار می‌رود.
15|von|از؛ مالِ|– ⬅️|Das Auto von Felix ist kaputt.|ماشینِ فلیکس خراب است.
15|durch|از میانِ، از وسطِ|– 🚶‍➡️|Am besten gehen Sie durch die Breite Straße.|بهتر است از خیابان برایته بروید.
15|bis|تا|– 🔚|Ich warte bis morgen.|تا فردا صبر می‌کنم.
15|ab|از (… به بعد)|– 🛫|Ab morgen muss ich arbeiten.|از فردا باید کار کنم.
15|seit|از (… تا حالا)|– ⏳|Ich wohne seit drei Jahren in Köln.|سه سال است که در کلن زندگی می‌کنم.
15|um|(ساعت) در؛ دورِ|– 🕖|Er kommt um sieben Uhr.|او ساعت هفت می‌آید.
15|für|برای|– 🎁|Das ist für Sie.|این برای شماست.
15|mit|با|– 🤝|Trinken Sie den Kaffee mit Milch?|قهوه را با شیر می‌خورید؟
15|ohne|بدونِ|– 🚫|Ohne Geld kann er nichts kaufen.|بدون پول نمی‌تواند چیزی بخرد.
15|gegen|علیهِ، مقابلِ؛ به (برخورد)|– ⚔️|Wer spielt gegen wen?|چه کسی با چه کسی بازی می‌کند؟
15|circa (ca.)|حدوداً، تقریباً|– ≈|Von Mainz nach Frankfurt sind es circa fünfzig Kilometer.|از ماینتس تا فرانکفورت حدود پنجاه کیلومتر است.
15|und|و|– ➕|Peter und Helmut sind meine Söhne.|پتر و هلموت پسرهای من هستند.
15|oder|یا|– 🔀|Wann können Sie kommen – heute oder morgen?|کی می‌توانید بیایید، امروز یا فردا؟
15|aber|اما، ولی|– ↩️|Ich bin oft im Büro, aber nur für wenige Stunden.|اغلب در دفترم، ولی فقط برای چند ساعت.
15|denn|چون، زیرا|– 💡|Ich kann nicht kommen, denn ich bin krank.|نمی‌توانم بیایم، چون مریضم.
15|also|پس، خب|– ➡️|Er hat Zeit, also muss er uns helfen.|او وقت دارد، پس باید به ما کمک کند.
15|dann|بعد، سپس|– ⏭️|Ich muss noch schnell zur Post, dann komme ich.|اول باید سریع بروم پست، بعد می‌آیم.
15|ich|من|– 🙋|Ich heiße Veronika.|اسم من ورونیکا است.
15|er|او (مذکر)|– 👨|Er heißt Ali.|اسم او علی است.
15|sie|او (مؤنث)؛ آن‌ها|– 👩|Wie heißt sie?|اسم او چیست؟
15|es|آن، او (خنثی)؛ (فاعل صوری)|– 🧸|Es regnet.|باران می‌بارد.
15|wir|ما|– 👥|Wir lernen Deutsch.|ما آلمانی یاد می‌گیریم.
15|Sie|شما (رسمی)|– 🎩|Wie heißen Sie, bitte?|اسم شما چیست، لطفاً؟
15|man|آدم، (فاعل نامعین)|– 🧑‍🤝‍🧑|Hier darf man nicht rauchen.|این‌جا نباید سیگار کشید.
15|dich|تو را|– 👉|Die Blumen sind für dich.|گل‌ها برای توست.
15|dir|به تو|– 🫵|Gefallen dir die Blumen?|از گل‌ها خوشت می‌آید؟
15|ihr / ihm / ihn|به او (مؤنث) / به او (مذکر) / او را (مذکر)|– 👫|Ruf ihn bitte an.|لطفاً به او زنگ بزن.
15|sich|خود (ضمیر انعکاسی)|– 🔄|Sie müssen sich erst anmelden.|اول باید ثبت‌نام کنید.
15|der, die, das|حرف تعریف معین؛ این، آن|– 🔵|Ich nehme das da.|آن یکی را برمی‌دارم.
15|ein-, eine|یک (حرف تعریف نامعین)|– 1️⃣|Ich nehme ein Bier. Willst du auch eins?|من یک آبجو برمی‌دارم. تو هم یکی می‌خواهی؟
15|mein-|ـَم، مالِ من|– 🙋|Mein Vater ist Arzt.|پدرم پزشک است.
15|dein-|ـَت، مالِ تو|– 🫵|Ist das dein Auto?|این ماشین توست؟
15|unser-|ـِمان، مالِ ما|– 👥|Das ist unsere Lehrerin.|این معلم ماست.
15|euer|ـِتان، مالِ شما (جمع خودمانی)|– 👫|Euer Kurs beginnt heute.|کلاستان امروز شروع می‌شود.
15|dies- (dieser, diese, dieses)|این|– 👇|Ich nehme lieber diesen Kuchen.|ترجیح می‌دهم این کیک را بردارم.
15|jed- (jeder, jede, jedes)|هر|– 🔁|Blumen kannst du in jedem Bahnhof kaufen.|گل را در هر ایستگاهی می‌توانی بخری.
15|all- (alle, alles)|همه، همه‌چیز|– 🌐|Sind alle da?|همه آمده‌اند؟
15|ander-|دیگر|– 🔄|Nein, ich möchte die andere.|نه، آن یکی را می‌خواهم.
15|beide|هر دو|– ✌️|Beide Eltern arbeiten.|پدر و مادر هر دو کار می‌کنند.
15|letzt-|آخرین؛ گذشته|– 🔚|Morgen ist der letzte Kurstag.|فردا آخرین روز کلاس است.
15|nächst-|بعدی، آینده|– ⏭️|Sehen wir uns nächste Woche?|هفته‌ی بعد همدیگر را می‌بینیم؟
15|meist- (die meisten)|بیشترِ، اکثرِ|– 📊|Die meisten Norddeutschen sind sehr groß.|بیشتر آلمانی‌های شمالی خیلی قدبلندند.
15|hallo|سلام (خودمانی)|– 👋|Hallo Inge! Wie geht’s?|سلام اینگه! چطوری؟
15|tschüss|خداحافظ (خودمانی)|– 👋|Junge Leute sagen meistens „tschüss!“.|جوان‌ها بیشتر «چوس!» می‌گویند.
15|(Auf) Wiedersehen!|خداحافظ (رسمی)|– 🤝|Auf Wiedersehen!|خداحافظ!
15|(Auf) Wiederhören!|خداحافظ (پشت تلفن)|– 📞|Wir müssen jetzt Schluss machen. Also auf Wiederhören!|باید دیگر تمامش کنیم. پس خداحافظ!
15|willkommen|خوش آمدید|– 🎉|Herzlich willkommen!|خیلی خوش آمدید!
15|der Schluss|پایان، آخر|– 🔚|Ich muss jetzt Schluss machen.|دیگر باید تمامش کنم.
15|bitte|لطفاً؛ خواهش می‌کنم|– 🙏|Eine Tasse Kaffee, bitte!|یک فنجان قهوه، لطفاً!
15|die Bitte|درخواست، خواهش|die Bitten 📝|Ich habe noch eine Bitte.|یک خواهش دیگر هم دارم.
15|danke|ممنون، متشکرم|– 😊|Soll ich Ihnen helfen? – Nein, danke!|کمکتان کنم؟ – نه، ممنون!
15|der Dank|تشکر|– 🙏|Vielen Dank!|خیلی ممنون!
15|die Entschuldigung|ببخشید؛ عذرخواهی|die Entschuldigungen 🙇|Entschuldigung! – Bitte.|ببخشید! – خواهش می‌کنم.
15|der Moment|لحظه|die Momente ⏳|Einen Moment bitte.|یک لحظه لطفاً.
15|die Ordnung|نظم؛ (in Ordnung = باشه، مرتب)|– 🆗|Das ist in Ordnung.|اشکالی ندارد. / باشه.
15|die Anrede|عنوان خطاب (اول نامه)|die Anreden 💬|Schreiben Sie auch eine Anrede und einen Gruß.|یک عنوان خطاب و یک سلام پایانی هم بنویسید.
15|lieb- (Liebe …, Lieber …)|عزیز|– 💌|Liebe Susanne, lieber Hans, …|سوزانه‌ی عزیز، هانس عزیز، …
15|der Gruß|سلام، درود|die Grüße 👋|Viele Grüße an Ihre Frau.|سلام مرا به همسرتان برسانید.
15|herzlich|صمیمانه|– ❤️|Herzlichen Glückwunsch!|صمیمانه تبریک می‌گویم!
15|die Prüfung|امتحان، آزمون|die Prüfungen 📝|Die Prüfung ist am Montag um 8.00 Uhr.|امتحان دوشنبه ساعت ۸ است.
15|der Test|آزمون، تست|die Tests 🧪|Der Test war einfach.|آزمون آسان بود.
15|der Teil|بخش، قسمت|die Teile 🧩|Lies bitte auch den zweiten Teil.|لطفاً بخش دوم را هم بخوان.
15|der Anfang|شروع، ابتدا|die Anfänge ▶️|Wir machen Anfang Juli Urlaub.|اوایل ژوئیه به تعطیلات می‌رویم.
15|das Ende|پایان، آخر|– ⏹️|Sie wohnt am Ende der Straße.|او ته خیابان زندگی می‌کند.
15|ankreuzen (kreuzt an)|علامت ضربدر زدن|– ☑️|Auf dem Formular müssen Sie etwas ankreuzen.|روی فرم باید چیزی را علامت بزنید.
15|der (Antwort-)Bogen|برگه (پاسخ‌نامه)|die Bögen 📄|Schreiben Sie Ihre Lösungen bitte auf den Antwortbogen.|لطفاً جواب‌هایتان را روی پاسخ‌نامه بنویسید.
15|die Lösung|جواب، راه‌حل|die Lösungen 🔑|Die Lösung ist ganz einfach.|جواب خیلی ساده است.
15|die Aussage|جمله، گزاره|die Aussagen 💭|Ist die Aussage richtig oder falsch?|این جمله درست است یا غلط؟
15|die Ansage|اعلام، پیام صوتی|die Ansagen 🔊|Hören Sie die Ansagen.|اعلام‌ها را گوش کنید.
15|das Ergebnis|نتیجه|die Ergebnisse 📊|Das Ergebnis des Tests bekommen Sie in zwei Wochen.|نتیجه‌ی آزمون را دو هفته‌ی دیگر می‌گیرید.`;
