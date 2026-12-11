export const PROFILE_META = {
  athlete: {
    label: 'Sportista',
    shortLabel: 'Sportista',
    description:
      'Visoka minutna ventilacija tokom treninga povećava unos finih čestica pri naporu.',
    sensitivityNote:
      'Pri intenzivnom trčanju pluća udišu 10–15× više vazduha često na usta, čime se zaobilazi nosna filtracija za PM2.5 i ozon.',
  },
  cardio_chronic: {
    label: 'H/K osoba',
    shortLabel: 'H/K osoba',
    description:
      'Pojačana osjetljivost na PM2.5, NO2 i SO2 — stroži pragovi za izlazak i napor.',
    sensitivityNote:
      'Fine čestice PM2.5 prolaze alveolarnu barijeru u krvotok i mogu izazvati vazokonstrikciju, aritmije ili bronhospazam već pri umjerenom indeksu.',
  },
  senior: {
    label: 'Starija osoba',
    shortLabel: 'Starija osoba',
    description:
      'Smanjen respiratorni kapacitet i sporije čišćenje disajnih puteva zahtijevaju umjerenost.',
    sensitivityNote:
      'Kod starijih osoba povišeni NO2 i PM10 brže iritiraju bronhije i opterećuju krvni pritisak, pa se preferiraju prirodne zone sa čistim vazduhom i kraće šetnje.',
  },
};

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function findNearestStation(coords, stations) {
  if (!stations.length) return { station: null, distanceKm: null };
  let best = stations[0];
  let bestDist = haversineKm(coords, { lat: best.lat, lng: best.lng });

  for (let i = 1; i < stations.length; i += 1) {
    const d = haversineKm(coords, { lat: stations[i].lat, lng: stations[i].lng });
    if (d < bestDist) {
      best = stations[i];
      bestDist = d;
    }
  }
  return { station: best, distanceKm: Number(bestDist.toFixed(1)) };
}

export function getLevelVisuals(level) {
  switch (level) {
    case 'green':
      return {
        levelLabel: 'Visok kvalitet vazduha',
        hexColor: '#16A34A',
        bgTintClass: 'bg-emerald-50',
        borderClass: 'border-emerald-200',
        textClass: 'text-emerald-800',
      };
    case 'yellow':
      return {
        levelLabel: 'Umjeren kvalitet vazduha',
        hexColor: '#CA8A04',
        bgTintClass: 'bg-amber-50',
        borderClass: 'border-amber-200',
        textClass: 'text-amber-800',
      };
    case 'orange':
      return {
        levelLabel: 'Snižen kvalitet vazduha',
        hexColor: '#EA580C',
        bgTintClass: 'bg-orange-50',
        borderClass: 'border-orange-200',
        textClass: 'text-orange-800',
      };
    case 'red':
    default:
      return {
        levelLabel: 'Nizak kvalitet vazduha',
        hexColor: '#DC2626',
        bgTintClass: 'bg-red-50',
        borderClass: 'border-red-200',
        textClass: 'text-red-800',
      };
  }
}

function buildPollutantNote(dominant, profileType) {
  switch (dominant) {
    case 'PM2.5':
      return profileType === 'athlete'
        ? 'Dominantan polutant je PM2.5: čestice manje od 2,5 mikrona prodiru duboko u plućne alveole tokom brzog disanja.'
        : 'Dominantan polutant je PM2.5: najopasnija frakcija za krvne sudove, srčani ritam i hronični bronhitis.';
    case 'PM10':
      return 'Dominantan polutant je PM10: krupnije suspendovane čestice koje iritiraju grlo, sinuse i gornje disajne puteve.';
    case 'NO2':
      return 'Dominantan polutant je NO2 (saobraćajni gas): izaziva sužavanje bronhija, naročito uz prometne ulice.';
    case 'O3':
      return 'Dominantan polutant je prizemni ozon (O3): najviši je u toplim poslijepodnevnim satima i smanjuje dubinu udaha.';
    case 'SO2':
      return 'Dominantan polutant je SO2: brzo nadražuje sluzokožu i može izazvati stezanje u grudima kod osjetljivih osoba.';
    case 'CO':
      return 'Dominantan polutant je ugljen-monoksid (CO): smanjuje kapacitet krvi za prenos kiseonika ka mišićima i srcu.';
    default:
      return 'Svi praćeni parametri (PM2.5, PM10, NO2, O3, SO2, CO) su u niskom opsegu prema EPA metodologiji.';
  }
}

export function computeAdvisory(station, profileType) {
  const caqi = station?.overallCaqi ?? 20;
  const dominant = station?.dominantPollutant ?? null;

  let multiplier = 1.0;
  if (profileType === 'cardio_chronic') {
    multiplier = 1.65;
  } else if (profileType === 'senior') {
    multiplier = 1.38;
  }

  const hasHighPm25 =
    station?.components?.some((c) => c.symbol === 'PM2.5' && (c.caqi ?? 0) >= 50) ?? false;
  const hasHighSo2OrNo2 =
    station?.components?.some(
      (c) => (c.symbol === 'SO2' || c.symbol === 'NO2') && (c.caqi ?? 0) >= 40
    ) ?? false;

  let extraPenalty = 0;
  if (profileType !== 'athlete' && hasHighPm25) extraPenalty += 10;
  if (profileType === 'cardio_chronic' && hasHighSo2OrNo2) extraPenalty += 8;

  const effectiveScore = Math.round(caqi * multiplier + extraPenalty);

  let level = 'green';
  if (effectiveScore <= 30) {
    level = 'green';
  } else if (effectiveScore <= 58) {
    level = 'yellow';
  } else if (effectiveScore <= 88) {
    level = 'orange';
  } else {
    level = 'red';
  }

  const visuals = getLevelVisuals(level);
  const pollutantInsight = buildPollutantNote(dominant, profileType);

  if (profileType === 'athlete') {
    if (level === 'green') {
      return {
        ...visuals,
        level,
        caqi,
        effectiveScore,
        dominantPollutant: dominant,
        movementStatus: 'go_out_freely',
        movementHeadline: 'Slobodan izlazak i pun trening na otvorenom',
        movementSummary:
          'Vazduh je visokog kvaliteta za sportiste. Preporučuju se intervalni treninzi, tempo trčanje i duge dionice bez ograničenja.',
        canRun: true,
        runAdvice: 'Trčanje dozvoljeno u svim zonama pulsa (Z1–Z5)',
        intensityLabel: 'Pun intenzitet (80–95% HR max)',
        maxDurationMinutes: 120,
        natureOnlyRecommended: false,
        pointsMultiplier: 1.0,
        pointsRuleText: '1,00 bod po km (preporučeno — odnos 1:1)',
        runnerMode: 'sprint',
        pollutantEffectNote: pollutantInsight,
        guidanceMessages: [
          {
            title: 'Optimalni uslovi za aerobni i anaerobni rad',
            detail:
              'Niske koncentracije čestica omogućavaju maksimalnu oksigenaciju bez iritacije disajnih puteva.',
          },
          {
            title: 'Hidratacija i elektroliti',
            detail:
              'Kod treninga dužih od 45 min nadoknadite natrijum i magnezijum radi očuvanja mišićne funkcije.',
          },
          {
            title: 'Iskoristite preporučene rute za trening',
            detail:
              'Svaki pređeni kilometar donosi punih 1:1 poena i bilježi se u Vašu statistiku aktivnosti.',
          },
        ],
      };
    }

    if (level === 'yellow') {
      return {
        ...visuals,
        level,
        caqi,
        effectiveScore,
        dominantPollutant: dominant,
        movementStatus: 'nature_only',
        movementHeadline: 'Kretanje preporučeno u prirodi i parkovima',
        movementSummary:
          'Povišene vrijednosti u urbanim zonama. Izbjegavajte bulevare i trčite isključivo u park-šumama, pored rijeka ili uz obalu.',
        canRun: true,
        runAdvice: 'Umjereno trčanje u prirodnim zonama (izbjegavati sprinteve uz saobraćaj)',
        intensityLabel: 'Umjeren aerobni tempo (65–75% HR max)',
        maxDurationMinutes: 60,
        natureOnlyRecommended: true,
        pointsMultiplier: 1.0,
        pointsRuleText: '1,00 bod po km u parkovima i prirodi (preporučeno — odnos 1:1)',
        runnerMode: 'jog',
        pollutantEffectNote: pollutantInsight,
        guidanceMessages: [
          {
            title: 'Birajte staze dalje od saobraćaja',
            detail:
              'Vegetacija i udaljenost od prometnih ulica smanjuju koncentraciju PM2.5 i NO2 za 30–50%.',
          },
          {
            title: 'Disanje na nos pri zagrijavanju',
            detail:
              'Prvih 15 minuta dišite isključivo na nos kako biste prirodno filtrirali sitne čestice.',
          },
          {
            title: 'Najbolji termin za trening',
            detail:
              'Planirajte aktivnost van špica saobraćaja (izbjegavajte 07:30–09:30 i 17:00–20:00).',
          },
        ],
      };
    }

    if (level === 'orange') {
      return {
        ...visuals,
        level,
        caqi,
        effectiveScore,
        dominantPollutant: dominant,
        movementStatus: 'caution_short',
        movementHeadline: 'Kratko kretanje u prirodi bez jakog trčanja',
        movementSummary:
          'Kvalitet vazduha je snižen. Visokointenzivno trčanje povećava unos zagađivača duboko u pluća — pređite na lagano trčkaranje ili brzi hod.',
        canRun: false,
        runAdvice: 'Ne preporučuje se jako trčanje — samo lagani oporavak ili brza šetnja u parku',
        intensityLabel: 'Lagani intenzitet (50–65% HR max)',
        maxDurationMinutes: 30,
        natureOnlyRecommended: true,
        pointsMultiplier: 0.5,
        pointsRuleText: '0,50 bod po km (smanjen koeficijent zbog sniženog kvaliteta vazduha)',
        runnerMode: 'walk',
        pollutantEffectNote: pollutantInsight,
        guidanceMessages: [
          {
            title: 'Zamijenite intervale treningom u zatvorenom',
            detail:
              'Ako radite trening snage ili visokog pulsa, premjestite ga u teretanu ili kućni prostor.',
          },
          {
            title: 'Antioksidativna podrška i zaštita',
            detail:
              'Nakon boravka na otvorenom isperite nos fiziološkim rastvorom i pojačajte unos vitamina C.',
          },
          {
            title: 'Pratite susjedne stanice na mapi',
            detail:
              'U našoj mapi provjerite obližnje prirodne zone (npr. Gornje Mrke ili obala) sa nižim indeksom.',
          },
        ],
      };
    }

    return {
      ...visuals,
      level: 'red',
      caqi,
      effectiveScore,
      dominantPollutant: dominant,
      movementStatus: 'stay_home',
      movementHeadline: 'Preporuka: Ostanite u zatvorenom prostoru',
      movementSummary:
        'Visoko zagađenje vazduha! Intenzivno disanje tokom aktivnosti vani može izazvati akutnu iritaciju bronhija i pad sportskih performansi.',
      canRun: false,
      runAdvice: 'Trčanje na otvorenom se ne preporučuje — trening odradite u zatvorenom',
      intensityLabel: 'Kućni trening / Oporavak',
      maxDurationMinutes: 0,
      natureOnlyRecommended: true,
      pointsMultiplier: 0.2,
      pointsRuleText: '0,20 bod po km (aktivnost vani nije preporučena)',
      runnerMode: 'indoors',
      pollutantEffectNote: pollutantInsight,
      guidanceMessages: [
        {
          title: 'Zatvorite prozore tokom temperaturne inverzije',
          detail:
            'U večernjim satima u kotlinama koncentracija PM2.5 naglo raste usljed grijanja i slabog vjetra.',
        },
        {
          title: 'Alternativa u zatvorenom prostoru',
          detail:
            'Fokusirajte se na mobilnost, core vježbe, sobni bicikl ili traku u klimatizovanom prostoru.',
        },
        {
          title: 'Poštovanje preporuke čuva formu',
          detail:
            'Odmor tokom dana sa visokim zagađenjem sprječava upalu disajnih puteva i pad VO2 max kapaciteta.',
        },
      ],
    };
  }

  const isCardio = profileType === 'cardio_chronic';

  if (level === 'green') {
    return {
      ...visuals,
      level,
      caqi,
      effectiveScore,
      dominantPollutant: dominant,
      movementStatus: 'go_out_freely',
      movementHeadline: 'Povoljan vazduh za sigurnu šetnju i rekreaciju',
      movementSummary: isCardio
        ? 'Parametri su u sigurnoj zoni za osobe sa kardiovaskularnim i respiratornim tegobama. Prijaće Vam redovna umjerena aktivnost.'
        : 'Kvalitet vazduha je odličan za starije osobe. Idealno vrijeme za dužu šetnju na svježem vazduhu.',
      canRun: !isCardio,
      runAdvice: isCardio
        ? 'Preporučuje se brza ili lagana šetnja; izbjegavajte nagla opterećenja bez zagrijavanja'
        : 'Lagani džoging ili energična šetnja potpuno bezbjedni',
      intensityLabel: isCardio
        ? 'Umjeren puls bez zadihanosti (55–70% HR max)'
        : 'Umjerena šetnja / lagani džoging',
      maxDurationMinutes: isCardio ? 60 : 75,
      natureOnlyRecommended: false,
      pointsMultiplier: 1.0,
      pointsRuleText: '1,00 bod po km (preporučeno — odnos 1:1)',
      runnerMode: isCardio ? 'jog' : 'sprint',
      pollutantEffectNote: pollutantInsight,
      guidanceMessages: [
        {
          title: 'Stabilan ritam disanja',
          detail: 'Održavajte tempo pri kojem možete nesmetano da vodite razgovor (tzv. talk test).',
        },
        {
          title: 'Redovna hidratacija',
          detail: 'Ponesite vodu i pravite kratke pauze na klupama u hladu ili zelenilu.',
        },
        {
          title: 'Maksimalni poeni za preporučeno kretanje',
          detail:
            'Aktivnost pri visokom kvalitetu vazduha donosi maksimalan skor poštovanja preporuka i 1:1 poene.',
        },
      ],
    };
  }

  if (level === 'yellow') {
    return {
      ...visuals,
      level,
      caqi,
      effectiveScore,
      dominantPollutant: dominant,
      movementStatus: 'nature_only',
      movementHeadline: 'Izlazak dozvoljen samo u prirodi, uz lagan tempo',
      movementSummary: isCardio
        ? 'Zbog osjetljivosti na fine čestice, krećite se isključivo u parkovima ili uz obalu, daleko od saobraćajnica.'
        : 'Umjeren vazduh zahtijeva oprez: birajte mirne prirodne rute bez uzbrdica i pratite kako se osjećate.',
      canRun: false,
      runAdvice: 'Samo lagana šetnja u parkovima i prirodi — bez trčanja',
      intensityLabel: 'Lagana šetnja (ravan teren)',
      maxDurationMinutes: isCardio ? 30 : 40,
      natureOnlyRecommended: true,
      pointsMultiplier: 0.8,
      pointsRuleText: '0,80 bod po km (dozvoljeno u prirodi uz ograničeno trajanje)',
      runnerMode: 'walk',
      pollutantEffectNote: pollutantInsight,
      guidanceMessages: [
        {
          title: isCardio ? 'Obavezna terapija pri ruci' : 'Izbjegavajte glavne ulice',
          detail: isCardio
            ? 'Ponesite propisanu terapiju (npr. pumpicu ili nitroglicerin) i prekinite šetnju pri prvom stezanju u grudima.'
            : 'Saobraćajne raskrsnice zadržavaju NO2 i ugljen-monoksid u nivou disanja.',
        },
        {
          title: 'Preporučeno doba dana',
          detail: 'Najčistiji vazduh je između 11:00 i 15:00 kada nema jutarnjeg ni večernjeg grijanja.',
        },
        {
          title: 'Pratite vremensko ograničenje',
          detail: `Zadržite se najviše ${isCardio ? 30 : 40} minuta napolju kako biste sačuvali visok skor poštovanja preporuka.`,
        },
      ],
    };
  }

  if (level === 'orange') {
    return {
      ...visuals,
      level,
      caqi,
      effectiveScore,
      dominantPollutant: dominant,
      movementStatus: 'caution_short',
      movementHeadline: 'Kratak izlazak samo ako je neophodno — bez fizičkog napora',
      movementSummary:
        'Povišena koncentracija štetnih čestica može opteretiti srce i pluća. Preporučuje se ostanak kod kuće ili kratka šetnja do 15 minuta u prirodi.',
      canRun: false,
      runAdvice: 'Zabranjeno trčanje i naporno hodanje — eventualno veoma lagan izlazak',
      intensityLabel: 'Minimalan napor / Boravak kod kuće',
      maxDurationMinutes: 15,
      natureOnlyRecommended: true,
      pointsMultiplier: 0.35,
      pointsRuleText: '0,35 bod po km (kretanje vani se ne preporučuje za Vaš profil)',
      runnerMode: 'walk',
      pollutantEffectNote: pollutantInsight,
      guidanceMessages: [
        {
          title: 'Zaštitite disajne puteve',
          detail: 'Ako morate napolje, koristite FFP2/N95 ili sportsku masku sa filterom za PM2.5 čestice.',
        },
        {
          title: 'Lagane vježbe u stanu',
          detail: 'Zamijenite šetnju laganim istezanjem i vježbama disanja u zatvorenom prostoru.',
        },
        {
          title: 'Kontrola pritiska i pulsa',
          detail: 'Zagađenje podiže sistemski pritisak — izmjerite pritisak ukoliko osjetite umor ili glavobolju.',
        },
      ],
    };
  }

  return {
    ...visuals,
    level: 'red',
    caqi,
    effectiveScore,
    dominantPollutant: dominant,
    movementStatus: 'stay_home',
    movementHeadline: 'Ostanite kod kuće — visok zdravstveni rizik',
    movementSummary:
      'Kvalitet vazduha je na kritično niskom nivou za Vaš zdravstveni profil. Svaki boravak napolju predstavlja opterećenje za kardiovaskularni i respiratorni sistem.',
    canRun: false,
    runAdvice: 'Strogo izbjegavati trčanje i šetnju na otvorenom',
    intensityLabel: 'Mirovanje u zatvorenom prostoru',
    maxDurationMinutes: 0,
    natureOnlyRecommended: true,
    pointsMultiplier: 0.1,
    pointsRuleText: '0,10 bod po km (izlazak nije preporučen)',
    runnerMode: 'indoors',
    pollutantEffectNote: pollutantInsight,
    guidanceMessages: [
      {
        title: 'Ne provjetravajte dok je zagađenje na kritičnom nivou',
        detail: 'Držite prozore zatvorene, a po mogućnosti koristite prečišćivač vazduha sa HEPA filterom.',
      },
      {
        title: 'Održavajte hidrataciju i topli napitak',
        detail: 'Čajevi i voda pomažu održavanju vlažnosti sluzokože disajnih puteva.',
      },
      {
        title: 'Sačuvajte zdravlje ostankom kod kuće',
        detail: 'Pametno izbjegavanje lošeg vazduha štiti disajne puteve i čuva Vaš skor poštovanja preporuka.',
      },
    ],
  };
}
