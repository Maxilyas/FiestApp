// Les compagnons peints : les fichiers de chaque forme — ses humeurs, que la
// niche échange en place à la révélation —, le monde vivant de leur forme
// ultime, et leur métamorphose de lumière, que l'Éclat ouvre : une forme de
// plus.
//
// Peints en images par `server/scripts/anime/compagnons.ts`, dans un seul
// style — la peinture lumineuse : une collection.
//
// Écrit par `server/scripts/anime/livrer-compagnons.ts` : on ne le retouche
// pas à la main, on relance la chaîne. Les fichiers sont dans
// `client/public/compagnons`, nommés par leur empreinte : un compagnon repeint
// change d'adresse, et aucun téléphone ne garde l'ancien.
import { inscrireDessin } from './medaillons'
import { Compagnon, type DessinDeCompagnon } from './Compagnon'

export const DESSINS: Record<string, DessinDeCompagnon> = {
  'cp:loup-louveteau': {
    perso: ['/compagnons/loup-louveteau-perso-512.100e072e6e.webp', '/compagnons/loup-louveteau-perso-256.4243eb1edf.webp'],
    humeurs: {
      ravi: ['/compagnons/loup-louveteau-ravi-512.4d63e62d26.webp', '/compagnons/loup-louveteau-ravi-256.6ea4dd2137.webp'],
      depite: ['/compagnons/loup-louveteau-depite-512.234918b39c.webp', '/compagnons/loup-louveteau-depite-256.2499370afd.webp'],
      triomphe: ['/compagnons/loup-louveteau-triomphe-512.7ee7b629ac.webp', '/compagnons/loup-louveteau-triomphe-256.0430a58873.webp'],
    },
  },
  'cp:loup-jeune': {
    disque: ['/compagnons/loup-jeune-disque-512.4f3483d374.webp', '/compagnons/loup-jeune-disque-256.d16245aa72.webp'],
    perso: ['/compagnons/loup-jeune-perso-512.8b9450ee34.webp', '/compagnons/loup-jeune-perso-256.abf42c9290.webp'],
    humeurs: {
      ravi: ['/compagnons/loup-jeune-ravi-512.39d071c2c0.webp', '/compagnons/loup-jeune-ravi-256.5860d73fd3.webp'],
      depite: ['/compagnons/loup-jeune-depite-512.dec6e577ab.webp', '/compagnons/loup-jeune-depite-256.68d28f5ab3.webp'],
      triomphe: ['/compagnons/loup-jeune-triomphe-512.b199c17935.webp', '/compagnons/loup-jeune-triomphe-256.dc81952109.webp'],
    },
  },
  'cp:loup-adulte': {
    disque: ['/compagnons/loup-adulte-disque-512.5f5c41d34f.webp', '/compagnons/loup-adulte-disque-256.b5f2f212d4.webp'],
    perso: ['/compagnons/loup-adulte-perso-512.99655a3d29.webp', '/compagnons/loup-adulte-perso-256.10abd4a8fd.webp'],
    humeurs: {
      ravi: ['/compagnons/loup-adulte-ravi-512.3c3aaa5655.webp', '/compagnons/loup-adulte-ravi-256.3fcce7db40.webp'],
      depite: ['/compagnons/loup-adulte-depite-512.9c264e23da.webp', '/compagnons/loup-adulte-depite-256.cec5b53b00.webp'],
      triomphe: ['/compagnons/loup-adulte-triomphe-512.2033ce56a9.webp', '/compagnons/loup-adulte-triomphe-256.72bb2e6237.webp'],
    },
  },
  'cp:loup-ultime': {
    disque: ['/compagnons/loup-ultime-disque-512.0d1ffab4ca.webp', '/compagnons/loup-ultime-disque-256.a28641f316.webp'],
    perso: ['/compagnons/loup-ultime-perso-512.d40242a86f.webp', '/compagnons/loup-ultime-perso-256.610728a646.webp'],
    humeurs: {
      ravi: ['/compagnons/loup-ultime-ravi-512.f8ff0ba2dc.webp', '/compagnons/loup-ultime-ravi-256.8100297051.webp'],
      depite: ['/compagnons/loup-ultime-depite-512.0fa215351b.webp', '/compagnons/loup-ultime-depite-256.42b44e7ac4.webp'],
      triomphe: ['/compagnons/loup-ultime-triomphe-512.b3bb66b752.webp', '/compagnons/loup-ultime-triomphe-256.0910a2f8ef.webp'],
    },
    vivant: {
      rubans: ['/compagnons/loup-ultime-vivant-rubans-512.ef4fdaa542.webp', '/compagnons/loup-ultime-vivant-rubans-256.f7beac4ff2.webp'],
    },
  },
  'cp:loup-tempete': {
    disque: ['/compagnons/loup-eclat-tempete-disque-512.fa1bb6ac7d.webp', '/compagnons/loup-eclat-tempete-disque-256.31cb1d0bb9.webp'],
    perso: ['/compagnons/loup-eclat-tempete-perso-512.ea6d90d657.webp', '/compagnons/loup-eclat-tempete-perso-256.5c3a9d3bfa.webp'],
    humeurs: {
      ravi: ['/compagnons/loup-eclat-tempete-ravi-512.53256141ac.webp', '/compagnons/loup-eclat-tempete-ravi-256.fe3d144cce.webp'],
      depite: ['/compagnons/loup-eclat-tempete-depite-512.d2dfdd7bd1.webp', '/compagnons/loup-eclat-tempete-depite-256.3d24d28d97.webp'],
      triomphe: ['/compagnons/loup-eclat-tempete-triomphe-512.4b36c82a90.webp', '/compagnons/loup-eclat-tempete-triomphe-256.f8e97888da.webp'],
    },
  },
  'cp:chat-chaton': {
    perso: ['/compagnons/chat-chaton-perso-512.87e13a2b28.webp', '/compagnons/chat-chaton-perso-256.9a1e4eae94.webp'],
    humeurs: {
      ravi: ['/compagnons/chat-chaton-ravi-512.3c22951e8b.webp', '/compagnons/chat-chaton-ravi-256.0290251640.webp'],
      depite: ['/compagnons/chat-chaton-depite-512.428e03daac.webp', '/compagnons/chat-chaton-depite-256.db8d06bf40.webp'],
      triomphe: ['/compagnons/chat-chaton-triomphe-512.288691295b.webp', '/compagnons/chat-chaton-triomphe-256.b62641d498.webp'],
    },
  },
  'cp:chat-jeune': {
    disque: ['/compagnons/chat-jeune-disque-512.b7e37eb905.webp', '/compagnons/chat-jeune-disque-256.91d0525b0d.webp'],
    perso: ['/compagnons/chat-jeune-perso-512.6adb68472b.webp', '/compagnons/chat-jeune-perso-256.ded493939b.webp'],
    humeurs: {
      ravi: ['/compagnons/chat-jeune-ravi-512.23b46cf84e.webp', '/compagnons/chat-jeune-ravi-256.eec0c99aa1.webp'],
      depite: ['/compagnons/chat-jeune-depite-512.cdc969e19e.webp', '/compagnons/chat-jeune-depite-256.67b663d487.webp'],
      triomphe: ['/compagnons/chat-jeune-triomphe-512.ff4cd1503f.webp', '/compagnons/chat-jeune-triomphe-256.20106f170a.webp'],
    },
  },
  'cp:chat-adulte': {
    disque: ['/compagnons/chat-adulte-disque-512.b3976cb4b8.webp', '/compagnons/chat-adulte-disque-256.11cc7bb551.webp'],
    perso: ['/compagnons/chat-adulte-perso-512.3b650b6bbb.webp', '/compagnons/chat-adulte-perso-256.6dd20c1a1e.webp'],
    humeurs: {
      ravi: ['/compagnons/chat-adulte-ravi-512.4e84a5ee6c.webp', '/compagnons/chat-adulte-ravi-256.0d3588c08c.webp'],
      depite: ['/compagnons/chat-adulte-depite-512.5caab5dd1b.webp', '/compagnons/chat-adulte-depite-256.6fd98bb77a.webp'],
      triomphe: ['/compagnons/chat-adulte-triomphe-512.53519f6da6.webp', '/compagnons/chat-adulte-triomphe-256.b9b84bd74a.webp'],
    },
  },
  'cp:chat-esprit': {
    disque: ['/compagnons/chat-esprit-disque-512.cfdf86bff6.webp', '/compagnons/chat-esprit-disque-256.bfebf160dd.webp'],
    perso: ['/compagnons/chat-esprit-perso-512.8e20b00408.webp', '/compagnons/chat-esprit-perso-256.3620435a2d.webp'],
    humeurs: {
      ravi: ['/compagnons/chat-esprit-ravi-512.f56ecc209f.webp', '/compagnons/chat-esprit-ravi-256.9ebbff3783.webp'],
      depite: ['/compagnons/chat-esprit-depite-512.744a9d69d4.webp', '/compagnons/chat-esprit-depite-256.fc4abc6485.webp'],
      triomphe: ['/compagnons/chat-esprit-triomphe-512.3ea4903728.webp', '/compagnons/chat-esprit-triomphe-256.8709bf1304.webp'],
    },
    vivant: {
      feux: ['/compagnons/chat-esprit-vivant-feux-512.0282eca064.webp', '/compagnons/chat-esprit-vivant-feux-256.37d251a356.webp'],
      lanternes: ['/compagnons/chat-esprit-vivant-lanternes-512.06e7fdf59f.webp', '/compagnons/chat-esprit-vivant-lanternes-256.7b842a2d40.webp'],
    },
  },
  'cp:chat-soleil': {
    disque: ['/compagnons/chat-eclat-soleil-disque-512.2855b4da7c.webp', '/compagnons/chat-eclat-soleil-disque-256.a04db3982c.webp'],
    perso: ['/compagnons/chat-eclat-soleil-perso-512.4429f7993a.webp', '/compagnons/chat-eclat-soleil-perso-256.df0c206e38.webp'],
    humeurs: {
      ravi: ['/compagnons/chat-eclat-soleil-ravi-512.14d0086454.webp', '/compagnons/chat-eclat-soleil-ravi-256.e4d2fd4175.webp'],
      depite: ['/compagnons/chat-eclat-soleil-depite-512.7de2bd4bb9.webp', '/compagnons/chat-eclat-soleil-depite-256.e3599a6f07.webp'],
      triomphe: ['/compagnons/chat-eclat-soleil-triomphe-512.7b8ea1b251.webp', '/compagnons/chat-eclat-soleil-triomphe-256.5cbcefcc81.webp'],
    },
  },
  'cp:tortue-bebe': {
    perso: ['/compagnons/tortue-bebe-perso-512.f7457465d2.webp', '/compagnons/tortue-bebe-perso-256.15f75b1d81.webp'],
    humeurs: {
      ravi: ['/compagnons/tortue-bebe-ravi-512.e56d9e68c4.webp', '/compagnons/tortue-bebe-ravi-256.6eddbeee36.webp'],
      depite: ['/compagnons/tortue-bebe-depite-512.5e3ad9912a.webp', '/compagnons/tortue-bebe-depite-256.9e32242d98.webp'],
      triomphe: ['/compagnons/tortue-bebe-triomphe-512.e74ef0aabf.webp', '/compagnons/tortue-bebe-triomphe-256.f6dd469432.webp'],
    },
  },
  'cp:tortue-jeune': {
    disque: ['/compagnons/tortue-jeune-disque-512.0128330159.webp', '/compagnons/tortue-jeune-disque-256.afa13da3ae.webp'],
    perso: ['/compagnons/tortue-jeune-perso-512.253923516e.webp', '/compagnons/tortue-jeune-perso-256.0c649250bf.webp'],
    humeurs: {
      ravi: ['/compagnons/tortue-jeune-ravi-512.1b681502ba.webp', '/compagnons/tortue-jeune-ravi-256.d177438b3e.webp'],
      depite: ['/compagnons/tortue-jeune-depite-512.e893b40033.webp', '/compagnons/tortue-jeune-depite-256.46bab54e39.webp'],
      triomphe: ['/compagnons/tortue-jeune-triomphe-512.fd3d5c4e7d.webp', '/compagnons/tortue-jeune-triomphe-256.1408b32d5b.webp'],
    },
  },
  'cp:tortue-adulte': {
    disque: ['/compagnons/tortue-adulte-disque-512.f56425ec50.webp', '/compagnons/tortue-adulte-disque-256.01b0b65f3e.webp'],
    perso: ['/compagnons/tortue-adulte-perso-512.b600008fda.webp', '/compagnons/tortue-adulte-perso-256.4f5603e6a6.webp'],
    humeurs: {
      ravi: ['/compagnons/tortue-adulte-ravi-512.fe147396c7.webp', '/compagnons/tortue-adulte-ravi-256.5ef25ca00d.webp'],
      depite: ['/compagnons/tortue-adulte-depite-512.88091ad266.webp', '/compagnons/tortue-adulte-depite-256.b1a3aae242.webp'],
      triomphe: ['/compagnons/tortue-adulte-triomphe-512.eaeeb45b52.webp', '/compagnons/tortue-adulte-triomphe-256.721300146b.webp'],
    },
  },
  'cp:tortue-ile': {
    disque: ['/compagnons/tortue-ile-disque-512.b8c7889314.webp', '/compagnons/tortue-ile-disque-256.181376fe54.webp'],
    perso: ['/compagnons/tortue-ile-perso-512.33b2dd6942.webp', '/compagnons/tortue-ile-perso-256.718d312b9f.webp'],
    humeurs: {
      ravi: ['/compagnons/tortue-ile-ravi-512.1611a2097a.webp', '/compagnons/tortue-ile-ravi-256.b5bfbc658b.webp'],
      depite: ['/compagnons/tortue-ile-depite-512.943c0d02c4.webp', '/compagnons/tortue-ile-depite-256.5c31c807d4.webp'],
      triomphe: ['/compagnons/tortue-ile-triomphe-512.d2d2fe1f56.webp', '/compagnons/tortue-ile-triomphe-256.0a7733387a.webp'],
    },
    vivant: {
      brume: ['/compagnons/tortue-ile-vivant-brume-512.36c0026f6d.webp', '/compagnons/tortue-ile-vivant-brume-256.efa2a254c4.webp'],
      oiseaux: ['/compagnons/tortue-ile-vivant-oiseaux-512.2f594abf90.webp', '/compagnons/tortue-ile-vivant-oiseaux-256.3b20a56fb7.webp'],
    },
  },
  'cp:tortue-fleurs': {
    disque: ['/compagnons/tortue-eclat-fleurs-disque-512.df9283f0f6.webp', '/compagnons/tortue-eclat-fleurs-disque-256.79e6e5af21.webp'],
    perso: ['/compagnons/tortue-eclat-fleurs-perso-512.e442a39d9e.webp', '/compagnons/tortue-eclat-fleurs-perso-256.beea4b6d4f.webp'],
    humeurs: {
      ravi: ['/compagnons/tortue-eclat-fleurs-ravi-512.6ba3575dc8.webp', '/compagnons/tortue-eclat-fleurs-ravi-256.566b1cda58.webp'],
      depite: ['/compagnons/tortue-eclat-fleurs-depite-512.2dd068feb4.webp', '/compagnons/tortue-eclat-fleurs-depite-256.d8359c20fc.webp'],
      triomphe: ['/compagnons/tortue-eclat-fleurs-triomphe-512.e8ee23bcbc.webp', '/compagnons/tortue-eclat-fleurs-triomphe-256.94207d061f.webp'],
    },
  },
  'cp:luciole-ver': {
    perso: ['/compagnons/luciole-ver-perso-512.a4b9d40260.webp', '/compagnons/luciole-ver-perso-256.ff6a0533fc.webp'],
    humeurs: {
      ravi: ['/compagnons/luciole-ver-ravi-512.5aaeb61c2c.webp', '/compagnons/luciole-ver-ravi-256.2ef053343c.webp'],
      depite: ['/compagnons/luciole-ver-depite-512.9e5d5d062f.webp', '/compagnons/luciole-ver-depite-256.c0b1a60aca.webp'],
      triomphe: ['/compagnons/luciole-ver-triomphe-512.bcd601085f.webp', '/compagnons/luciole-ver-triomphe-256.50413c4e33.webp'],
    },
  },
  'cp:luciole-jeune': {
    disque: ['/compagnons/luciole-jeune-disque-512.8e8c95a620.webp', '/compagnons/luciole-jeune-disque-256.a522f02370.webp'],
    perso: ['/compagnons/luciole-jeune-perso-512.57b52d6147.webp', '/compagnons/luciole-jeune-perso-256.8b78361cad.webp'],
    humeurs: {
      ravi: ['/compagnons/luciole-jeune-ravi-512.15db7ce90a.webp', '/compagnons/luciole-jeune-ravi-256.cfd4876f5d.webp'],
      depite: ['/compagnons/luciole-jeune-depite-512.f3f3648d5b.webp', '/compagnons/luciole-jeune-depite-256.1703065855.webp'],
      triomphe: ['/compagnons/luciole-jeune-triomphe-512.79133a54dd.webp', '/compagnons/luciole-jeune-triomphe-256.8003ff0679.webp'],
    },
  },
  'cp:luciole-adulte': {
    disque: ['/compagnons/luciole-adulte-disque-512.a92a966b06.webp', '/compagnons/luciole-adulte-disque-256.47272a5157.webp'],
    perso: ['/compagnons/luciole-adulte-perso-512.e5127129d8.webp', '/compagnons/luciole-adulte-perso-256.7be24ca457.webp'],
    humeurs: {
      ravi: ['/compagnons/luciole-adulte-ravi-512.4161f11092.webp', '/compagnons/luciole-adulte-ravi-256.b7c6e8b56b.webp'],
      depite: ['/compagnons/luciole-adulte-depite-512.2c6d7cc3c9.webp', '/compagnons/luciole-adulte-depite-256.4e3c905825.webp'],
      triomphe: ['/compagnons/luciole-adulte-triomphe-512.bae43399ec.webp', '/compagnons/luciole-adulte-triomphe-256.2f39993e10.webp'],
    },
  },
  'cp:luciole-constellation': {
    disque: ['/compagnons/luciole-constellation-disque-512.5de93a1eb8.webp', '/compagnons/luciole-constellation-disque-256.eb550ad55a.webp'],
    perso: ['/compagnons/luciole-constellation-perso-512.7f0f972adc.webp', '/compagnons/luciole-constellation-perso-256.a684dbff5b.webp'],
    humeurs: {
      ravi: ['/compagnons/luciole-constellation-ravi-512.45457017a0.webp', '/compagnons/luciole-constellation-ravi-256.8aba8e9d69.webp'],
      depite: ['/compagnons/luciole-constellation-depite-512.2b8c1525a6.webp', '/compagnons/luciole-constellation-depite-256.c18ae38bb5.webp'],
      triomphe: ['/compagnons/luciole-constellation-triomphe-512.4d3fa17565.webp', '/compagnons/luciole-constellation-triomphe-256.688ae63366.webp'],
    },
    vivant: {
      lucioles: ['/compagnons/luciole-constellation-vivant-lucioles-512.7d7c1ec9b9.webp', '/compagnons/luciole-constellation-vivant-lucioles-256.942a9acee8.webp'],
    },
  },
  'cp:luciole-aurore': {
    disque: ['/compagnons/luciole-eclat-aurore-disque-512.0a12b631ac.webp', '/compagnons/luciole-eclat-aurore-disque-256.de7f9c721d.webp'],
    perso: ['/compagnons/luciole-eclat-aurore-perso-512.89ab824e0d.webp', '/compagnons/luciole-eclat-aurore-perso-256.5e67fb5a46.webp'],
    humeurs: {
      ravi: ['/compagnons/luciole-eclat-aurore-ravi-512.33b1d548f8.webp', '/compagnons/luciole-eclat-aurore-ravi-256.286d9b9c41.webp'],
      depite: ['/compagnons/luciole-eclat-aurore-depite-512.27f8cda958.webp', '/compagnons/luciole-eclat-aurore-depite-256.66f791d769.webp'],
      triomphe: ['/compagnons/luciole-eclat-aurore-triomphe-512.79b24d1ffa.webp', '/compagnons/luciole-eclat-aurore-triomphe-256.daaa3a5388.webp'],
    },
  },
  'cp:panda-bebe': {
    perso: ['/compagnons/panda-bebe-perso-512.06d9c70dba.webp', '/compagnons/panda-bebe-perso-256.a5331a38c4.webp'],
    humeurs: {
      ravi: ['/compagnons/panda-bebe-ravi-512.4b9c1f8acd.webp', '/compagnons/panda-bebe-ravi-256.d055f84acc.webp'],
      depite: ['/compagnons/panda-bebe-depite-512.7e651cf21e.webp', '/compagnons/panda-bebe-depite-256.99acd3b074.webp'],
      triomphe: ['/compagnons/panda-bebe-triomphe-512.225b83a2c3.webp', '/compagnons/panda-bebe-triomphe-256.004bd6d2b4.webp'],
    },
  },
  'cp:panda-jeune': {
    disque: ['/compagnons/panda-jeune-disque-512.a22e27f366.webp', '/compagnons/panda-jeune-disque-256.e475566ce6.webp'],
    perso: ['/compagnons/panda-jeune-perso-512.8c3b5637a8.webp', '/compagnons/panda-jeune-perso-256.d7a01c3390.webp'],
    humeurs: {
      ravi: ['/compagnons/panda-jeune-ravi-512.e542721684.webp', '/compagnons/panda-jeune-ravi-256.1f0a415825.webp'],
      depite: ['/compagnons/panda-jeune-depite-512.0375916126.webp', '/compagnons/panda-jeune-depite-256.278999e06f.webp'],
      triomphe: ['/compagnons/panda-jeune-triomphe-512.12a9482986.webp', '/compagnons/panda-jeune-triomphe-256.025e7d2b0f.webp'],
    },
  },
  'cp:panda-adulte': {
    disque: ['/compagnons/panda-adulte-disque-512.f13f378a10.webp', '/compagnons/panda-adulte-disque-256.dc02b2985f.webp'],
    perso: ['/compagnons/panda-adulte-perso-512.9184b1c9c2.webp', '/compagnons/panda-adulte-perso-256.b936da3bb2.webp'],
    humeurs: {
      ravi: ['/compagnons/panda-adulte-ravi-512.ccfaf9eebb.webp', '/compagnons/panda-adulte-ravi-256.e9f537aabd.webp'],
      depite: ['/compagnons/panda-adulte-depite-512.a4d90fdd49.webp', '/compagnons/panda-adulte-depite-256.18ee321e49.webp'],
      triomphe: ['/compagnons/panda-adulte-triomphe-512.471fcebe00.webp', '/compagnons/panda-adulte-triomphe-256.87d5472a6b.webp'],
    },
  },
  'cp:panda-erable': {
    disque: ['/compagnons/panda-erable-disque-512.c928bee42b.webp', '/compagnons/panda-erable-disque-256.cd6a7f683d.webp'],
    perso: ['/compagnons/panda-erable-perso-512.6ab9cc1744.webp', '/compagnons/panda-erable-perso-256.051d1bb55a.webp'],
    humeurs: {
      ravi: ['/compagnons/panda-erable-ravi-512.728be176fd.webp', '/compagnons/panda-erable-ravi-256.23ba9489cd.webp'],
      depite: ['/compagnons/panda-erable-depite-512.4e117be7bc.webp', '/compagnons/panda-erable-depite-256.5a6ac96878.webp'],
      triomphe: ['/compagnons/panda-erable-triomphe-512.0bf69de513.webp', '/compagnons/panda-erable-triomphe-256.a8b02e6d1b.webp'],
    },
    vivant: {
      feuilles: ['/compagnons/panda-erable-vivant-feuilles-512.1fdacf5757.webp', '/compagnons/panda-erable-vivant-feuilles-256.317d7620b6.webp'],
    },
  },
  'cp:panda-sakura': {
    disque: ['/compagnons/panda-eclat-sakura-disque-512.97fe7ea67d.webp', '/compagnons/panda-eclat-sakura-disque-256.eb275c0b9c.webp'],
    perso: ['/compagnons/panda-eclat-sakura-perso-512.6fd44f7527.webp', '/compagnons/panda-eclat-sakura-perso-256.00d50505dd.webp'],
    humeurs: {
      ravi: ['/compagnons/panda-eclat-sakura-ravi-512.6e1ac91b8d.webp', '/compagnons/panda-eclat-sakura-ravi-256.ec3edcce21.webp'],
      depite: ['/compagnons/panda-eclat-sakura-depite-512.ecaf52c5b2.webp', '/compagnons/panda-eclat-sakura-depite-256.3565feee9a.webp'],
      triomphe: ['/compagnons/panda-eclat-sakura-triomphe-512.6d35ebd87b.webp', '/compagnons/panda-eclat-sakura-triomphe-256.20082c446c.webp'],
    },
  },
  'cp:transfuge-eclos': {
    perso: ['/compagnons/transfuge-eclos-perso-512.109284d620.webp', '/compagnons/transfuge-eclos-perso-256.d8f3e9d15a.webp'],
    humeurs: {
      ravi: ['/compagnons/transfuge-eclos-ravi-512.fccad1bb91.webp', '/compagnons/transfuge-eclos-ravi-256.588d379f09.webp'],
      depite: ['/compagnons/transfuge-eclos-depite-512.d702f7d3c1.webp', '/compagnons/transfuge-eclos-depite-256.3b978805a4.webp'],
      triomphe: ['/compagnons/transfuge-eclos-triomphe-512.534bfa0834.webp', '/compagnons/transfuge-eclos-triomphe-256.5894fe201c.webp'],
    },
  },
  'cp:transfuge-jeune': {
    disque: ['/compagnons/transfuge-jeune-disque-512.2ea1c164fb.webp', '/compagnons/transfuge-jeune-disque-256.af431f3556.webp'],
    perso: ['/compagnons/transfuge-jeune-perso-512.4e8fd1811d.webp', '/compagnons/transfuge-jeune-perso-256.fb6c70ac79.webp'],
    humeurs: {
      ravi: ['/compagnons/transfuge-jeune-ravi-512.46d491ffbf.webp', '/compagnons/transfuge-jeune-ravi-256.b3b4eb22ef.webp'],
      depite: ['/compagnons/transfuge-jeune-depite-512.fd96d47004.webp', '/compagnons/transfuge-jeune-depite-256.cff5fa16d0.webp'],
      triomphe: ['/compagnons/transfuge-jeune-triomphe-512.b72044e7ad.webp', '/compagnons/transfuge-jeune-triomphe-256.0d6d2d3008.webp'],
    },
  },
  'cp:transfuge-adulte': {
    disque: ['/compagnons/transfuge-adulte-disque-512.5ad8e65f4d.webp', '/compagnons/transfuge-adulte-disque-256.2f43db5c61.webp'],
    perso: ['/compagnons/transfuge-adulte-perso-512.893f306285.webp', '/compagnons/transfuge-adulte-perso-256.2a8e533ccb.webp'],
    humeurs: {
      ravi: ['/compagnons/transfuge-adulte-ravi-512.bda22f6f41.webp', '/compagnons/transfuge-adulte-ravi-256.a32ec97140.webp'],
      depite: ['/compagnons/transfuge-adulte-depite-512.abe96040b4.webp', '/compagnons/transfuge-adulte-depite-256.6aff3c1573.webp'],
      triomphe: ['/compagnons/transfuge-adulte-triomphe-512.18cf976409.webp', '/compagnons/transfuge-adulte-triomphe-256.18e2a201ce.webp'],
    },
  },
  'cp:transfuge-etoiles': {
    disque: ['/compagnons/transfuge-etoiles-disque-512.3489ed7e87.webp', '/compagnons/transfuge-etoiles-disque-256.7c5428a1ef.webp'],
    perso: ['/compagnons/transfuge-etoiles-perso-512.bbf20a74f9.webp', '/compagnons/transfuge-etoiles-perso-256.9ad8753c9c.webp'],
    humeurs: {
      ravi: ['/compagnons/transfuge-etoiles-ravi-512.91940ddda9.webp', '/compagnons/transfuge-etoiles-ravi-256.1e4aa08af9.webp'],
      depite: ['/compagnons/transfuge-etoiles-depite-512.ac58b5c9d2.webp', '/compagnons/transfuge-etoiles-depite-256.3a322858a3.webp'],
      triomphe: ['/compagnons/transfuge-etoiles-triomphe-512.074a774f25.webp', '/compagnons/transfuge-etoiles-triomphe-256.41492fc37a.webp'],
    },
    vivant: {
      lunes: ['/compagnons/transfuge-etoiles-vivant-lunes-512.52cd6c2dba.webp', '/compagnons/transfuge-etoiles-vivant-lunes-256.92c325c537.webp'],
    },
  },
  'cp:transfuge-nebuleuse': {
    disque: ['/compagnons/transfuge-eclat-nebuleuse-disque-512.75fc45b1a5.webp', '/compagnons/transfuge-eclat-nebuleuse-disque-256.16221edf03.webp'],
    perso: ['/compagnons/transfuge-eclat-nebuleuse-perso-512.0d8a3822d4.webp', '/compagnons/transfuge-eclat-nebuleuse-perso-256.fe21eef601.webp'],
    humeurs: {
      ravi: ['/compagnons/transfuge-eclat-nebuleuse-ravi-512.e41dd95efa.webp', '/compagnons/transfuge-eclat-nebuleuse-ravi-256.f49c42e984.webp'],
      depite: ['/compagnons/transfuge-eclat-nebuleuse-depite-512.b9603be978.webp', '/compagnons/transfuge-eclat-nebuleuse-depite-256.450d529176.webp'],
      triomphe: ['/compagnons/transfuge-eclat-nebuleuse-triomphe-512.1671a9881d.webp', '/compagnons/transfuge-eclat-nebuleuse-triomphe-256.2e1bacde2f.webp'],
    },
  },
}

// Évalué, le dessin est là pour tout `Avatar` de la page (voir `medaillons.ts`).
inscrireDessin({ Compagnon, compagnons: DESSINS })
