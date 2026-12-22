export const roster = {
  characters: [
    {
      id: 1,
      name: "Kyra",
      portrait: "portraits/01-kyra.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "9665389d1e63e8747f421b770934079a6304117cd341ce529ff34e7d0fb1f1ba",
      statPreferences: {
        primary: ["speed", "magic"],
        secondary: ["strength"],
        lowerPriority: [],
        notes:
          "Geschwindigkeit und Magie ungefähr gleich wichtig; zusätzlich gute Stärke.",
        source: "user_description",
      },
      class: "Klasse 1",
    },
    {
      id: 2,
      name: "Rai",
      portrait: "portraits/02-rai.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "57c4e243cc148692b8d5c8562d0a5b2bf8ad4c75cf8a6dfc7a97f99b425ae592",
      statPreferences: {
        primary: ["strength", "speed", "magic"],
        secondary: [],
        lowerPriority: [],
        notes:
          "Schnell und stark mit guter Magie, aber deutlich weniger auf extremes Tempo spezialisiert als Elysia.",
        source: "user_description",
      },
      class: "Klasse 1",
    },
    {
      id: 3,
      name: "Mira",
      portrait: "portraits/03-mira.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "e651f69057eacd3b455deb04a160759791220c656d9a9e66c0680930128f184f",
      statPreferences: {
        primary: ["magic", "intelligence", "life"],
        secondary: [],
        lowerPriority: ["strength"],
        notes:
          "Magie und Intelligenz im Vordergrund; relativ viel Leben, wenig körperliche Kraft.",
        source: "user_description",
      },
      class: "Klasse 1",
    },
    {
      id: 4,
      name: "Tarek",
      portrait: "portraits/04-tarek.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "5f9502b86e83d55497604bfa93fdf3f54693745d9feb4ef570f56556c872c5bc",
      statPreferences: {
        primary: ["life", "strength", "endurance"],
        secondary: [],
        lowerPriority: ["speed"],
        notes:
          "Robuster Tank mit sehr viel Leben, Stärke und Ausdauer; Geschwindigkeit deutlich schwächer.",
        source: "user_description",
      },
      class: "Klasse 1",
    },
    {
      id: 5,
      name: "Elysia",
      portrait: "portraits/05-elysia.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "a8863718ff857832a8167c422d7a53b49a54033c9b554845ee119b10f501dc82",
      statPreferences: {
        primary: ["speed"],
        secondary: ["intelligence", "magic"],
        lowerPriority: ["strength"],
        notes:
          "Sehr schnelle Kämpferin mit Curved Dagger, intelligent und magisch gut; einzelne Treffer eher schwächer.",
        source: "user_description",
      },
      class: "Klasse 1",
    },
    {
      id: 6,
      name: "Darian",
      portrait: "portraits/06-darian.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "bf1b960f72db87537ecffdd398b32b540c01496cf6d89e4e1c71bf52d0509e2c",
      statPreferences: {
        primary: ["strength", "speed"],
        secondary: ["magic", "intelligence"],
        lowerPriority: [],
        notes:
          "Ausgewogener Schwertduellant mit Lichtmagie. Die genaue Rangfolge ist ein Vorschlag aus der Beschreibung, nicht ausdrücklich festgelegt.",
        source: "interpretation_of_user_description",
      },
      class: "Klasse 2",
    },
    {
      id: 7,
      name: "Selene",
      portrait: "portraits/07-selene.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "b4ff3edf9a8b68caa45c5f86f9eecbcf01c50d438115f3afbc8cdf62766c97d6",
      statPreferences: {
        primary: ["speed", "strength", "magic"],
        secondary: [],
        lowerPriority: [],
        notes: "Schnell, stark und magisch begabt; Schatten und Eis.",
        source: "user_description",
      },
      class: "Klasse 2",
    },
    {
      id: 8,
      name: "Kael",
      portrait: "portraits/08-kael.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "05aa6fa6e311ee9e11287d329904827ca7616bb6607d1b135bf2b358343313af",
      statPreferences: {
        primary: ["life", "strength", "magic"],
        secondary: ["endurance"],
        lowerPriority: ["speed"],
        notes:
          "Erde/Feuer-Tank: Leben, Stärke und Magie; zusätzliche Ausdauer passt zur defensiven Rolle. Ausdauer und niedrigeres Tempo sind ergänzend interpretiert.",
        source: "user_description_with_interpreted_secondary_priorities",
      },
      class: "Klasse 2",
    },
    {
      id: 9,
      name: "Liora",
      portrait: "portraits/09-liora.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "9f17d74e0fed1c7a90fc1d0ef627623d345b1da211960b61c5a18a4551c6d49a",
      statPreferences: {
        primary: ["magic", "intelligence", "speed"],
        secondary: [],
        lowerPriority: [],
        notes:
          "Schnelle Wassermagierin mit Dreizack; viel Magie und Intelligenz.",
        source: "user_description",
      },
      class: "Klasse 2",
    },
    {
      id: 10,
      name: "Eren",
      portrait: "portraits/10-eren.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "b4e8ee578167f35f86381a478c981cbe179f77f1a32991a24ca12dd5e719f281",
      statPreferences: {
        primary: ["speed"],
        secondary: ["life", "magic"],
        lowerPriority: [],
        notes:
          "Sehr stark auf Geschwindigkeit ausgerichtet; zusätzlich etwas mehr Leben und Magie.",
        source: "user_description",
      },
      class: "Klasse 3",
    },
    {
      id: 11,
      name: "Adriel",
      portrait: "portraits/11-adriel.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "7dca4e7f6e78816b486fa341dfc7f019a9491365cd1ea86a2bfb17826697a7d5",
      statPreferences: {
        primary: ["speed", "strength", "magic"],
        secondary: ["intelligence"],
        lowerPriority: [],
        notes:
          "Schneller, starker und magisch guter Katana-Kämpfer; außerdem intelligent.",
        source: "user_description",
      },
      class: "Klasse 3",
    },
    {
      id: 12,
      name: "Kiera",
      portrait: "portraits/12-kiera.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "416cc4783aab48d5217a312f0b7159cfef6ff12fcacfad3d4808e8ba9249b529",
      statPreferences: {
        primary: ["speed"],
        secondary: ["magic", "strength"],
        lowerPriority: [],
        notes:
          "Geschwindigkeit ist der klare Schwerpunkt; Magie und Stärke sind die weiteren besten Werte.",
        source: "user_description",
      },
      class: "Klasse 3",
    },
    {
      id: 13,
      name: "Prof. Thorne",
      portrait: "portraits/13-prof-thorne.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "c2818e24feb8f5b22cca87ecfbfc155b006245e7598b1392ed64facebd8516e7",
      statPreferences: {
        primary: ["life", "strength", "endurance"],
        secondary: [],
        lowerPriority: [],
        notes: "Tank: Leben, Stärke und Ausdauer.",
        source: "user_description",
      },
      class: "Lehrer",
    },
    {
      id: 14,
      name: "Ms. Selene",
      portrait: "portraits/14-ms-selene.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "a5525fdc156fa7ba6e7da5ad3bbcded4a8a4608f6105bd1ca5bcfa5773768959",
      statPreferences: {
        primary: ["intelligence", "magic"],
        secondary: [],
        lowerPriority: [],
        notes:
          "Lehrerin mit klarem Schwerpunkt auf Intelligenz und Magie. Nicht mit der Schülerin Selene verwechseln.",
        source: "user_description",
      },
      class: "Lehrer",
    },
    {
      id: 15,
      name: "Lady Lysandra",
      portrait: "portraits/15-lady-lysandra.jpg",
      portraitMimeType: "image/jpeg",
      portraitSha256:
        "5ecbe541979aa683f957648c6eaac8f85f10b829d53f0a2c1dfc89a28928f1ba",
      statPreferences: {
        primary: ["speed"],
        secondary: ["magic"],
        lowerPriority: [],
        notes: "Sehr schnelle Messerkämpferin mit guter Magie.",
        source: "user_description",
      },
      class: "Lehrer",
    },
  ],
  statLabels: {
    life: "Leben",
    strength: "Stärke",
    intelligence: "Intelligenz",
    endurance: "Ausdauer",
    magic: "Magie",
    speed: "Geschwindigkeit",
  },
};
