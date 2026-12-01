import { BALANCE } from '../game/balance.js';
import { CHARACTERS } from '../game/characters.js';

// Espace insécable : le « % » reste collé à son nombre.
const percent = (ratio) =>
  `${(ratio * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}${String.fromCharCode(160)}%`;
const [first, second, third, fourth, fifth] = BALANCE.milestones;

// Les chiffres viennent de balance.js : les règles restent justes si l'équilibrage change.
const RULES = [
  {
    title: 'Le but',
    items: [
      "Frappez le boss : chaque point de dégât vous rapporte une pièce d'or.",
      'Dépensez cet or à la guilde pour recruter des héros et descendre toujours plus bas.',
      `Le donjon est sauvé quand ${CHARACTERS.at(-1).name}, la ${CHARACTERS.length}e recrue, rejoint vos rangs.`,
    ],
  },
  {
    title: 'Une aventure au long cours',
    items: [
      "Le jeu est fait pour durer : comptez une cinquantaine d'heures, réparties sur plusieurs jours.",
      'Jouez quelques instants ou des heures, puis revenez : votre partie est gardée dans ce navigateur.',
    ],
  },
  {
    title: 'Les héros',
    items: [
      'Ils frappent tout seuls, chaque seconde.',
      `Un clic inflige ${BALANCE.clickBase} dégât, plus ${percent(BALANCE.clickShare)} de la force de vos héros.`,
      `La production d'un héros double à ${first}, ${second}, ${third}, ${fourth} et ${fifth} exemplaires, puis tous les 50.`,
    ],
  },
  {
    title: 'Les boss',
    items: [
      'Chaque boss vaincu verse une prime en or.',
      `Tous les ${BALANCE.guardianEvery} étages, un gardien plus coriace barre la route. Il rapporte une grosse prime et +${percent(BALANCE.guardianBonus)} de dégâts permanents.`,
    ],
  },
  {
    title: 'Les expéditions',
    items: [
      `À partir de ${BALANCE.expeditionSlots[0]} héros recrutés, envoyez une équipe en mission. Elle avance seule, même jeu fermé.`,
      'Un héros parti continue de produire : vous ne perdez rien à l’envoyer.',
      `Une mission rapporte de l'or, avec un bonus si ses héros ont beaucoup d'exemplaires (jusqu'à +${percent(BALANCE.teamBonusMax)}).`,
      `Les longues missions rapportent aussi des reliques : chacune donne +${percent(BALANCE.relicBonus)} de dégâts permanents, ${BALANCE.relicMax} au maximum.`,
      `Une deuxième équipe s'ouvre à ${BALANCE.expeditionSlots[1]} héros, une troisième à ${BALANCE.expeditionSlots[2]}.`,
    ],
  },
  {
    title: 'En votre absence',
    items: [
      `Jeu fermé ou onglet en arrière-plan, vos héros rapportent ${percent(BALANCE.awayRate)} de leur production, pendant ${BALANCE.awayCap / 3600} heures au maximum.`,
      'Les boss vous attendent : ils ne perdent pas de vie pendant ce temps.',
    ],
  },
  {
    title: 'Fair-play',
    items: [
      `Seuls ${BALANCE.maxClicksPerSecond} clics par seconde comptent. Un auto-clicker n'ira pas plus vite.`,
    ],
  },
];

export default function HowToPlay() {
  return (
    <div className="rules">
      {RULES.map((rule) => (
        <section key={rule.title}>
          <h3>{rule.title}</h3>
          <ul>
            {rule.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
