import { createKarsilamaScene } from './karsilama.js';
import { createHazirlikScene } from './hazirlik.js';
import { createAnilarScene } from './anilar.js';
import { createSarkilarScene } from './sarkilar.js';
import { createNergislerScene } from './nergisler.js';
import { createKartopuScene } from './kartopu.js';
import { createKarkuresiScene } from './karkuresi.js';
import { createMektupScene } from './mektup.js';
import { createDavetiyeScene } from './davetiye.js';
import { createPastaScene } from './pasta.js';

export const SAHNELER = {
  pasta: createPastaScene,
  karsilama: createKarsilamaScene,
  hazirlik: createHazirlikScene,
  anilar: createAnilarScene,
  kartopu: createKartopuScene,
  karkuresi: createKarkuresiScene,
  sarkilar: createSarkilarScene,
  nergisler: createNergislerScene,
  mektup: createMektupScene,
  davetiye: createDavetiyeScene,
};

export const SAHNE_SIRASI = {
  yarin: ['karsilama', 'hazirlik', 'kartopu', 'anilar', 'sarkilar', 'nergisler', 'karkuresi', 'mektup', 'davetiye'],
  dogumgunu: ['pasta', 'karsilama', 'hazirlik', 'kartopu', 'anilar', 'sarkilar', 'nergisler', 'karkuresi', 'mektup', 'davetiye'],
  hatira: ['pasta', 'karsilama', 'hazirlik', 'kartopu', 'anilar', 'sarkilar', 'nergisler', 'karkuresi', 'mektup', 'davetiye'],
};
