// Sitedeki BÜTÜN yazılar burada. Bir cümleyi değiştirmek için sadece bu dosyayı düzenle.
// *yıldız arası* yazılar italik görünür.

const ortak = {
  anilar: { title: 'Anılarımız', sub: 'Kaydır, birine dokun', hint: 'devam etmek için dokun' },
  sarkilar: { title: 'VEE ŞARKILAR', sub: "Birini seç, gerisini Limon'la Badem halleder", hint: 'devam etmek için boş bir yere dokun' },
  kartopu: { title: 'Kartopu savaşı!', sub: "Limon'u yenebilecek misinn?", hint: 'dokunarak at ❄' },
  karkuresi: { title: 'Bu dünya…', sub: 'aslında küçücük', hint: 'telefonu salla 🔮' },
  nergisler: { title: 'Senin çiçeklerin 🌼', sub: 'her biri, senin için sevgilim', hint: 'dokun, biraz daha açsın 🌼' },
};

export const METIN = {
  // 5 Aralık 00:00'dan (İstanbul) önce
  yarin: {
    karsilama: { title: 'İpek…', sub: "Limon ile Badem'in sana bir sürprizi var", hint: 'onlara bir tıkla bakalım' },
    hazirlik: { title: 'Yarın çok özel bir gün…', sub: 'Limon ile Badem hazırlığa başladı bile. Işıkları yakmalarına yardım edersen çok mutlu olurlarrr', hint: 'ışıklara dokun' },
    anilar: ortak.anilar,
    kartopu: ortak.kartopu,
    sarkilar: ortak.sarkilar,
    karkuresi: ortak.karkuresi,
    nergisler: ortak.nergisler,
    mektup: { title: 'Badem bir şey getirdi', sub: 'AAAA bu sana…', hint: 'zarfa dokun' },
    davetiye: { title: 'Ve son olarak…', sub: "Limon'un taşıdığı zarf senin için", hint: 'mühre dokun' },
  },
  // 5 Aralık boyunca
  dogumgunu: {
    pasta: { title: 'İYİ Kİ DOĞDUN CANIM SEVGİLİMMM', sub: 'Önce mumlar veee', hint: 'mumları üfle 🎂', bitti: 'İYİ Kİ DOĞDUNNNN' },
    karsilama: { title: 'İpek…', sub: "Limon ile Badem'in sana bir sürprizi var", hint: 'onlara bir tıkla bakalım' },
    hazirlik: { title: 'Bugün senin günün!', sub: 'Limon ile Badem her yeri süslüyor. Işıkları yakmalarına yardım eder misinnn?', hint: 'ışıklara dokun' },
    anilar: ortak.anilar,
    kartopu: ortak.kartopu,
    sarkilar: ortak.sarkilar,
    karkuresi: ortak.karkuresi,
    nergisler: ortak.nergisler,
    mektup: { title: 'Badem bir şey getirdi', sub: 'AAAA bu sana…', hint: 'zarfa dokun' },
    davetiye: { title: 'Ve son olarak…', sub: "Limon'un taşıdığı zarf senin için", hint: 'mühre dokun' },
  },
  // 5 Aralık bittikten sonra (hatıra)
  hatira: {
    pasta: { title: '', sub: 'Bir kez daha üfle, öylesineee', hint: 'mumları üfle 🎂', bitti: 'İyi ki doğdun İpek' },
    karsilama: { title: 'İpek…', sub: 'Limon ile Badem seni yine bekliyordu', hint: 'onlara bir tıkla bakalım' },
    hazirlik: { title: 'O gün böyle başlamıştı', sub: 'Işıkları bir kez daha yak', hint: 'ışıklara dokun' },
    anilar: ortak.anilar,
    kartopu: ortak.kartopu,
    sarkilar: ortak.sarkilar,
    karkuresi: ortak.karkuresi,
    nergisler: ortak.nergisler,
    mektup: { title: 'Badem mektubu saklamış', sub: 'Bir daha okumak istersin diyee', hint: 'zarfa dokun' },
    davetiye: { title: 'Ve o davet…', sub: 'Hatıra olarak burada duruyor', hint: 'mühre dokun' },
  },

  ui: {
    yukleniyor: 'Limon ile Badem hazırlanıyor…',
    basla: 'Başlamak için dokun',
    hepsiYandi: 'Harikaaa! Her şey hazır o zaman.',
    mikrofon: 'Mumları üfle',
    mikrofonYok: 'Mumlara dokunarak da söndürebilirsinnn',
    sesAc: 'Sesi aç', sesKapat: 'Sesi kapat',
  },

  mektup: {
    yarin: [
      'İpek,',
      "Bunu okuyorsan Limon'la Badem işlerini yapmış demektir. Birkaç gündür üçümüz gizli bir plan kuruyoruz. Badem az kalsın ağzından kaçırıyordu ama Limon neyse ki hemen sürpriz kalması gerektiğini söyledi :P",
      'Sana bir şey yazmak yerine bir şey yapmak istedim. Bazı şeyler için kelimeler yetmiyor ancak bugün sana olan sonsuz sevgimi ve doğum günü neşeni biraz olsun neşeli bir şekilde anlatmak için bunu hazırladım.',
      'Umarım ki yeni yaşında kalbin kadar güzel olan her şey seni bulur sevgilim. Unutma, hayatta ne ile karşılaşacak olursan ol, hiçbir şekilde korkma. İlerle ve yüreğinin dediğini takip et çünkü ben her zaman yanında olacağım.',
      'Bir de… yarın seni bekleyen bir şey var. Daha fazlasını söylersem Limon bana kızabilir :(',
      'İyi ki doğdun, iyi ki varsın sevgilim. 🤍',
      'Seni çok seviyorum,',
      'Enes',
    ],
    dogumgunu: [
      'İpek,',
      "Bunu okuyorsan Limon'la Badem işlerini yapmış demektir. Birkaç gündür üçümüz gizli bir plan kuruyoruz. Badem az kalsın ağzından kaçırıyordu ama Limon neyse ki hemen sürpriz kalması gerektiğini söyledi :P",
      'Sana bir şey yazmak yerine bir şey yapmak istedim. Bazı şeyler için kelimeler yetmiyor ancak bugün sana olan sonsuz sevgimi ve doğum günü neşeni biraz olsun neşeli bir şekilde anlatmak için bunu hazırladım.',
      'Umarım ki yeni yaşında kalbin kadar güzel olan her şey seni bulur sevgilim. Unutma, hayatta ne ile karşılaşacak olursan ol, hiçbir şekilde korkma. İlerle ve yüreğinin dediğini takip et çünkü ben her zaman yanında olacağım.',
      'Bir de… bugün seni bekleyen bir şey var. Daha fazlasını söylersem Limon bana kızabilir :(',
      'İyi ki doğdun, iyi ki varsın sevgilim. 🤍',
      'Seni çok seviyorum,',
      'Enes',
    ],
  },

  fotolar: [
    { dosya: 'assets/foto/01.webp', baslik: 'Galata', not: 'O GÜN SANA BİR SÖZ VERMİŞTİM VE TUTMA ZAMANIM GELDİİİ' },
    { dosya: 'assets/foto/02.webp', baslik: 'Kafe', not: 'Mimonta içtiğimiz her zamanki gibi harika ve mükemmel bi gündüü' },
    { dosya: 'assets/foto/03.webp', baslik: 'Park', not: 'Kazanan yine sendinnn (ama biraz eğim vardı 😛 (!))' },
    { dosya: 'assets/foto/04.webp', baslik: 'Akşamüstü', not: 'HER ŞEY İÇİN SANA MİNNETTARIMMMM' },
  ],

  kartopuBitis: { title: 'Kazanan: İpek 🏆', sub: 'Limon pes etti 🏳️', hint: 'devam etmek için dokun' },
  kureMesaj: 'Ama benim bütün dünyam bu kürenin içinde: sen.',

  // Şarkılarımız sahnesi — sırası önemsiz
  sarkilar: [
    { id: '2t0wwvR15fc3K1ey8OiOaN', ad: 'Selfless', sanatci: 'The Strokes' },
    { id: '2cGxRwrMyEAp8dEbuZaVv6', ad: 'Instant Crush', sanatci: 'Daft Punk ft. Julian Casablancas' },
    { id: '6VtcgrVYo2xfygcWAfRpd1', ad: 'The World Is Ugly', sanatci: 'My Chemical Romance' },
  ],
  sarkiUi: { ac: "Spotify'da aç ↗", not: "Tam şarkı için Spotify'da aç", yuklenmedi: 'Oynatıcı yüklenemedi, şarkılar Spotify’da seni bekliyor' },

  kart: {
    ust: 'Limon & Badem seni davet ediyor',
    baslik: 'Doğum gününü birlikte kutlayalım',
    tarih: '5 Aralık 2026, Cumartesi',
    saat: 'Saat 12:00',
    yer: 'Süreyyapaşa Marmaray durağı',
    not: 'Seni oradan alacağım.',
    sonrasi: 'Gerisi sürpriz 🤍',
    harita: 'Haritada aç',
    takvim: 'Takvime ekle',
    bugun: "Bugün 12:00'de! · ",
    hatira: '5 Aralık 2026 🤍',
  },
};
