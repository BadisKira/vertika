import { LienEmail, PageLegale, type SectionLegale } from "~/components/legal/page-legale";
import { DELAI_RETRAIT_HEURES, EMAIL_CONTACT, EMAIL_RETRAIT } from "~/lib/legal";

export function meta() {
  return [
    { title: "Signaler un contenu — Vertika" },
    {
      name: "description",
      content:
        "Comment signaler à Vertika une vidéo ou un clip qui porte atteinte à vos droits ou qui est illicite, et dans quel délai il est traité.",
    },
  ];
}

const sections: SectionLegale[] = [
  {
    id: "qui",
    titre: "Qui peut signaler",
    contenu: (
      <>
        <p>
          Toute personne peut signaler un contenu : le titulaire des droits sur une vidéo, une
          personne filmée sans son accord, ou quiconque estime qu'un contenu est illicite.
        </p>
        <p>
          Les vidéos et les clips stockés sur Vertika ne sont visibles que par le compte qui les a
          créés. Si un clip publié sur un réseau social vous concerne, signalez-le aussi à ce
          réseau : nous ne pouvons agir que sur les fichiers que nous hébergeons.
        </p>
      </>
    ),
  },
  {
    id: "contenu",
    titre: "Ce que doit contenir votre message",
    contenu: (
      <ul>
        <li>Votre nom et votre adresse e-mail.</li>
        <li>
          Le contenu concerné : le lien du clip ou de la vidéo, ou à défaut une description
          précise (titre, chaîne, date de publication).
        </li>
        <li>
          La raison du signalement : le droit auquel le contenu porte atteinte, ou la loi qu'il
          enfreint.
        </li>
        <li>Une déclaration que les informations données sont exactes, à votre connaissance.</li>
      </ul>
    ),
  },
  {
    id: "traitement",
    titre: "Ce qui se passe ensuite",
    contenu: (
      <>
        <p>
          Nous accusons réception de votre message et nous le traitons sous{" "}
          {DELAI_RETRAIT_HEURES} heures. Si le signalement est fondé, nous supprimons le contenu
          et prévenons le compte qui l'a envoyé. Nous vous informons de la décision prise.
        </p>
        <p>
          Un compte qui envoie de façon répétée des contenus signalés à juste titre est fermé.
        </p>
      </>
    ),
  },
  {
    id: "contestation",
    titre: "Contester une suppression",
    contenu: (
      <p>
        Si l'un de vos contenus a été supprimé et que vous pensez que c'est une erreur, écrivez à{" "}
        <LienEmail adresse={EMAIL_CONTACT} /> en expliquant pourquoi. Nous
        réexaminons la décision et vous répondons.
      </p>
    ),
  },
];

export default function Retrait() {
  return (
    <PageLegale
      titre="Signaler un contenu"
      chapo={
        <p>
          Une vidéo ou un clip traité par Vertika porte atteinte à vos droits ou vous semble
          illicite ? Signalez-le par e-mail : nous le retirons s'il enfreint nos conditions ou la
          loi.
        </p>
      }
      enAvant={
        <div className="rounded-md border-2 border-jaune bg-card p-5 sm:p-6">
          <p className="text-sm text-muted-foreground">Adresse des signalements</p>
          <a
            href={`mailto:${EMAIL_RETRAIT}`}
            className="font-etroit mt-1 block break-all rounded-sm text-3xl font-extrabold leading-tight underline decoration-jaune decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-4xl"
          >
            {EMAIL_RETRAIT}
          </a>
          <p className="mt-3 text-muted-foreground">
            Réponse et traitement sous {DELAI_RETRAIT_HEURES} heures.
          </p>
        </div>
      }
      sections={sections}
    />
  );
}
