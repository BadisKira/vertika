import { LienExterne, LienEmail, PageLegale, type SectionLegale } from "~/components/legal/page-legale";
import { CONSERVATION, EMAIL_CONTACT, SOUS_TRAITANTS } from "~/lib/legal";

export function meta() {
  return [
    { title: "Confidentialité — Vertika" },
    {
      name: "description",
      content:
        "Les données que Vertika collecte, pourquoi, qui les traite, combien de temps elles sont gardées et comment exercer vos droits.",
    },
  ];
}

const sections: SectionLegale[] = [
  {
    id: "responsable",
    titre: "Qui est responsable de vos données",
    contenu: (
      <p>
        Vertika est responsable des données traitées sur ce site. Pour toute question sur vos
        données, écrivez à <LienEmail adresse={EMAIL_CONTACT} />.
      </p>
    ),
  },
  {
    id: "donnees",
    titre: "Les données que nous collectons",
    contenu: (
      <ul>
        <li>
          <strong>Votre compte :</strong> adresse e-mail, et nom et photo si vous vous connectez
          avec Google.
        </li>
        <li>
          <strong>Vos vidéos :</strong> les fichiers envoyés, leur piste audio, leur
          transcription et les clips produits.
        </li>
        <li>
          <strong>Votre chaîne YouTube, si vous la connectez :</strong> l'identifiant de
          votre chaîne, l'autorisation d'accès accordée par Google et les liens des vidéos que
          vous importez.
        </li>
        <li>
          <strong>Vos achats :</strong> crédits, abonnement et factures. Le numéro de votre carte
          est saisi chez Stripe : nous ne le voyons jamais.
        </li>
        <li>
          <strong>Votre utilisation du site :</strong> pages consultées, actions dans
          l'application, erreurs rencontrées, adresse IP dans les journaux techniques.
        </li>
      </ul>
    ),
  },
  {
    id: "usages",
    titre: "Pourquoi nous les utilisons",
    contenu: (
      <>
        <ul>
          <li>
            Fabriquer vos clips et vous prévenir par e-mail quand ils sont prêts : c'est
            l'exécution du contrat qui nous lie.
          </li>
          <li>Facturer et tenir notre comptabilité : c'est une obligation légale.</li>
          <li>
            Mesurer l'audience et corriger les erreurs : c'est notre intérêt légitime à faire
            fonctionner le service.
          </li>
        </ul>
        <p>
          Nous ne vendons pas vos données. Nous n'utilisons ni vos vidéos ni leurs transcriptions
          pour entraîner des modèles d'intelligence artificielle.
        </p>
      </>
    ),
  },
  {
    id: "youtube",
    titre: "Les données de votre chaîne YouTube",
    contenu: (
      <>
        <p>
          Si vous connectez votre chaîne YouTube, Vertika utilise les services d'API YouTube avec
          un accès en lecture seule : nous lisons l'identifiant de votre chaîne et les
          informations des vidéos dont vous collez le lien. Nous utilisons ces données uniquement
          pour :
        </p>
        <ul>
          <li>vérifier que la vidéo provient de votre chaîne ;</li>
          <li>télécharger la vidéo dont vous avez collé le lien, pour en faire des clips.</li>
        </ul>
        <p>
          Nous ne les utilisons pas pour de la publicité, nous ne les vendons pas, et personne
          chez Vertika ne les consulte, sauf avec votre accord, pour la sécurité ou pour respecter
          la loi. La vidéo téléchargée suit les règles de conservation de toute vidéo envoyée.
          Quand vous déconnectez votre chaîne, retirez l'accès depuis votre compte Google ou
          supprimez votre compte Vertika, nous effaçons l'autorisation d'accès et l'identifiant
          de votre chaîne.
        </p>
        <p>
          L'utilisation et le transfert à toute autre application des informations reçues des API
          Google, y compris lors de la connexion avec Google, respectent les{" "}
          <LienExterne href="https://developers.google.com/terms/api-services-user-data-policy">
            règles d'utilisation des données utilisateur des services d'API Google
          </LienExterne>
          , y compris les exigences d'usage limité (« Limited Use »).
        </p>
        <p>
          En connectant votre chaîne, vous acceptez les{" "}
          <LienExterne href="https://www.youtube.com/t/terms">
            conditions d'utilisation de YouTube
          </LienExterne>
          . La{" "}
          <LienExterne href="https://policies.google.com/privacy">
            règle de confidentialité de Google
          </LienExterne>{" "}
          s'applique aussi. Vous pouvez retirer l'accès de Vertika à tout moment depuis la page{" "}
          <LienExterne href="https://myaccount.google.com/permissions">
            autorisations de votre compte Google
          </LienExterne>
          .
        </p>
      </>
    ),
  },
  {
    id: "sous-traitants",
    titre: "Les prestataires qui traitent vos données",
    contenu: (
      <>
        <p>
          Ces prestataires traitent des données pour notre compte, seulement pour faire
          fonctionner Vertika :
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-base">
            <thead>
              <tr className="border-b border-border text-foreground">
                <th scope="col" className="py-2 pr-4 font-semibold">Prestataire</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Rôle</th>
                <th scope="col" className="py-2 font-semibold">Données traitées</th>
              </tr>
            </thead>
            <tbody>
              {SOUS_TRAITANTS.map((s) => (
                <tr key={s.nom} className="border-b border-border align-top last:border-b-0">
                  <th scope="row" className="py-2.5 pr-4 font-semibold text-foreground">
                    {s.nom}
                  </th>
                  <td className="py-2.5 pr-4">{s.role}</td>
                  <td className="py-2.5">{s.donnees}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Certains de ces prestataires traitent des données hors de l'Union européenne, notamment
          aux États-Unis. Ces transferts sont encadrés par les clauses contractuelles types de la
          Commission européenne ou par le cadre de protection des données UE–États-Unis.
        </p>
      </>
    ),
  },
  {
    id: "conservation",
    titre: "Combien de temps nous les gardons",
    contenu: (
      <ul>
        <li>Vidéos envoyées : {CONSERVATION.sourcesJours} jours, puis suppression automatique.</li>
        <li>Clips : {CONSERVATION.clipsJours} jours, puis suppression automatique.</li>
        <li>Compte : jusqu'à sa suppression.</li>
        <li>Factures : 10 ans, durée imposée par le Code de commerce.</li>
      </ul>
    ),
  },
  {
    id: "cookies",
    titre: "Cookies",
    contenu: (
      <p>
        Vertika n'utilise que les cookies nécessaires pour garder votre session ouverte. La mesure
        d'audience fonctionne sans cookie tiers. C'est pourquoi le site n'affiche pas de bandeau
        de consentement.
      </p>
    ),
  },
  {
    id: "droits",
    titre: "Vos droits",
    contenu: (
      <>
        <p>
          Vous pouvez accéder à vos données, les corriger, les supprimer, les récupérer dans un
          format lisible, ou vous opposer à leur traitement. Écrivez à{" "}
          <LienEmail adresse={EMAIL_CONTACT} /> : nous répondons sous un mois.
        </p>
        <p>
          Si notre réponse ne vous convient pas, vous pouvez adresser une réclamation à la{" "}
          <LienExterne href="https://www.cnil.fr/fr/plaintes">CNIL</LienExterne>.
        </p>
      </>
    ),
  },
];

export default function Confidentialite() {
  return (
    <PageLegale
      titre="Confidentialité"
      chapo={
        <p>
          Cette page explique quelles données Vertika collecte quand vous utilisez le site, ce que
          nous en faisons et comment vous pouvez les contrôler.
        </p>
      }
      sections={sections}
    />
  );
}
