import { Link } from "react-router";

import { LienEmail, LienExterne, PageLegale, type SectionLegale } from "~/components/legal/page-legale";
import { CONSERVATION, EMAIL_CONTACT } from "~/lib/legal";

export function meta() {
  return [
    { title: "Conditions d'utilisation — Vertika" },
    {
      name: "description",
      content:
        "Les règles d'utilisation de Vertika : compte, droits sur les vidéos, crédits, conservation des fichiers et responsabilités.",
    },
  ];
}

const sections: SectionLegale[] = [
  {
    id: "service",
    titre: "Le service",
    contenu: (
      <p>
        Vertika découpe une vidéo longue que vous envoyez en clips verticaux, recadrés et
        sous-titrés. En créant un compte, vous acceptez ces conditions.
      </p>
    ),
  },
  {
    id: "compte",
    titre: "Votre compte",
    contenu: (
      <p>
        Vous vous connectez avec Google ou avec un lien envoyé par e-mail. Vous êtes responsable
        de l'accès à votre boîte mail et à votre compte Google, et de tout ce qui est fait depuis
        votre compte Vertika.
      </p>
    ),
  },
  {
    id: "droits",
    titre: "Vos droits sur les vidéos",
    contenu: (
      <>
        <p>
          <strong>
            Vous garantissez détenir tous les droits nécessaires sur chaque vidéo que vous
            envoyez
          </strong>{" "}
         : droits d'auteur, droits sur la musique et les images utilisées, et accord des
          personnes qui apparaissent à l'écran. Avant chaque envoi de fichier, vous le confirmez en
          cochant une case ; nous gardons la date de cette confirmation.
        </p>
        <p>
          Si vous importez une vidéo depuis votre chaîne YouTube, vous acceptez aussi les 
          <LienExterne href="https://www.youtube.com/t/terms">
            conditions d'utilisation de YouTube
          </LienExterne>
          .
        </p>
        <p>
          Vous restez propriétaire de vos vidéos et de vos clips. Vous autorisez seulement Vertika
          à les traiter pour fabriquer vos clips, pendant la durée de conservation.
        </p>
        <p>
          Si un tiers réclame des droits sur une vidéo que vous avez envoyée, vous en assumez seul
          les conséquences et vous garantissez Vertika contre toute réclamation à ce titre.
        </p>
      </>
    ),
  },
  {
    id: "retrait",
    titre: "Contenus interdits et retrait",
    contenu: (
      <>
        <p>
          N'envoyez pas de contenu illégal, haineux, violent, à caractère sexuel impliquant des
          mineurs, ou qui porte atteinte à la vie privée ou aux droits d'autrui.
        </p>
        <p>
          Vertika peut supprimer, sans préavis, tout contenu signalé ou manifestement illicite, et
          suspendre le compte qui l'a envoyé. Pour signaler un contenu, suivez la{" "}
          <Link to="/retrait">procédure de signalement</Link>.
        </p>
      </>
    ),
  },
  {
    id: "credits",
    titre: "Crédits et paiement",
    contenu: (
      <>
        <p>
          Un crédit vaut une minute de vidéo, arrondie à la minute supérieure : la durée de toute
          la vidéo en mode automatique, ou la somme des passages choisis en mode « Mes passages ».
          Les crédits sont réservés au lancement de la tâche et vous sont rendus si elle échoue
          définitivement.
        </p>
        <p>
          Des crédits sont offerts à l'inscription. Sur le plan gratuit, les clips portent un
          filigrane Vertika. Les prix des plans payants sont affichés avant tout paiement. Le
          paiement, les factures et la résiliation de l'abonnement passent par Stripe.
        </p>
      </>
    ),
  },
  {
    id: "conservation",
    titre: "Conservation des fichiers",
    contenu: (
      <p>
        Les vidéos envoyées sont supprimées {CONSERVATION.sourcesJours} jours après leur envoi.
        Les clips sont supprimés {CONSERVATION.clipsJours} jours après leur création.
        Téléchargez ceux que vous voulez garder avant cette date : une fois supprimés, ils ne
        peuvent pas être récupérés.
      </p>
    ),
  },
  {
    id: "ia",
    titre: "Des clips choisis par une intelligence artificielle",
    contenu: (
      <p>
        Les passages, les titres et les sous-titres sont produits automatiquement. Ils peuvent
        contenir des erreurs. Relisez vos clips avant de les publier : vous êtes responsable de ce
        que vous publiez.
      </p>
    ),
  },
  {
    id: "responsabilite",
    titre: "Disponibilité et responsabilité",
    contenu: (
      <p>
        Nous faisons notre possible pour que Vertika fonctionne en continu, sans pouvoir le
        garantir. Vertika n'est pas responsable des pertes indirectes, comme une perte d'audience
        ou de revenus, liées à l'utilisation du service.
      </p>
    ),
  },
  {
    id: "fin",
    titre: "Supprimer votre compte",
    contenu: (
      <p>
        Vous pouvez demander la suppression de votre compte à tout moment en écrivant à{" "}
        <LienEmail adresse={EMAIL_CONTACT} />. Vos vidéos, vos clips et vos
        crédits restants sont alors supprimés.
      </p>
    ),
  },
  {
    id: "modifications",
    titre: "Modifications et droit applicable",
    contenu: (
      <p>
        Nous pouvons modifier ces conditions. En cas de changement important, nous vous
        prévenons par e-mail avant qu'il s'applique. Ces conditions sont soumises au droit
        français.
      </p>
    ),
  },
];

export default function Cgu() {
  return (
    <PageLegale
      titre="Conditions d'utilisation"
      chapo={
        <p>
          Ces conditions expliquent ce que vous pouvez attendre de Vertika et ce que Vertika
          attend de vous, en particulier sur les droits des vidéos que vous envoyez.
        </p>
      }
      sections={sections}
    />
  );
}
