/**
 * LE PÉRIMÈTRE DES MOTEURS OBSERVÉS, LU DANS LE CONTRAT.
 *
 * `legal/offres-et-tarifs.md` §3 désigne les moteurs de réponse effectivement observés, et se dit
 * « volontairement restrictive ». C'est la RÉFÉRENCE : aucune page publique ne doit annoncer un
 * périmètre plus large qu'elle. Si un texte et elle divergent, c'est le texte qui a tort.
 *
 * CE MODULE NE RECOPIE AUCUN NOM DE MOTEUR. Il lit le tableau. Ajouter un moteur à l'annexe, ou
 * faire passer ChatGPT de « non » à « oui », change donc ce que les gardes exigent, sans qu'on ait
 * à y revenir — et c'est le seul endroit où cette liste doit vivre.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export interface MoteurDeclare {
  /** Le nom tel que l'annexe l'écrit, balisage retiré. */
  readonly nom: string;
  /** `true` quand la colonne « Observé aujourd'hui » commence par « oui ». */
  readonly observe: boolean;
}

/** Chemin de la référence, relatif à la racine du dépôt. */
export const ANNEXE_OFFRES = path.join("legal", "offres-et-tarifs.md");

/**
 * Les moteurs que l'annexe déclare, dans son ordre.
 *
 * Lève si le tableau est introuvable ou dégénéré : une liste vide ferait passer toutes les gardes
 * qui s'appuient dessus, ce qui est le pire résultat possible pour une garde de périmètre.
 */
export function moteursDeclares(racine: string = process.cwd()): readonly MoteurDeclare[] {
  const texte = readFileSync(path.join(racine, ANNEXE_OFFRES), "utf8");
  const lignes = [...texte.matchAll(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/gm)];
  const moteurs: MoteurDeclare[] = [];
  for (const [, colonne1, colonne2] of lignes) {
    const nom = colonne1.replace(/\*\*/g, "").trim();
    const etat = colonne2.replace(/\*\*/g, "").trim().toLowerCase();
    // L'en-tête et la ligne de séparation du tableau ne décrivent pas un moteur.
    if (/^moteur$/i.test(nom) || /^-+$/.test(nom)) continue;
    if (!/^oui\b/.test(etat) && !/^non\b/.test(etat)) continue;
    moteurs.push({ nom, observe: /^oui\b/.test(etat) });
  }
  if (moteurs.length < 2) {
    throw new Error(
      `${ANNEXE_OFFRES} : ${moteurs.length} moteur(s) lu(s) dans le tableau du §3. La garde de ` +
        `périmètre ne peut pas s'appuyer sur une liste dégénérée — vérifier que le tableau existe ` +
        `toujours et qu'il porte bien une colonne « Observé aujourd'hui ».`,
    );
  }
  return moteurs;
}

export function moteursObserves(racine?: string): readonly string[] {
  return moteursDeclares(racine).filter((m) => m.observe).map((m) => m.nom);
}

export function moteursNonObserves(racine?: string): readonly string[] {
  return moteursDeclares(racine).filter((m) => !m.observe).map((m) => m.nom);
}

/**
 * MARQUEUR de la déclaration de périmètre, porté par l'élément qui dit ce qui est dû aujourd'hui.
 *
 * LIMITE EXPLICITE, et elle doit être lue avant de se fier à la garde : ce marqueur atteste qu'une
 * déclaration de périmètre EXISTE sur la page, pas qu'elle est juste. Vérifier sa justesse
 * demanderait de comparer deux textes rédigés, ce qu'aucun motif ne fait. La garde ferme donc une
 * classe précise — « une page nomme un moteur non encore observé sans dire nulle part ce qui est
 * observé » — et pas davantage. Le reste tient à la relecture.
 */
export const MARQUEUR_PERIMETRE = 'data-role="engine-scope"';
