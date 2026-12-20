import { Field, FileDrop } from "../ui/Field";
import { formatSize } from "../../utils/format";
import { tr } from "../../i18n";

const ACCEPT = ".zip,.apk,.gz,.elf,.bin,.img,.hex";

/**
 * Contenu du sas dans le formulaire d'un programme.
 * Props : f (formulaire) ; program (null si nouveau) ; file, onFile : nouveau fichier choisi.
 */
export default function AirlockFields({ f, program, file, onFile }) {
  return (
    <fieldset className="plain-fieldset stack airlock-fields">
      <legend className="h3">{tr("Sas sécurisé")}</legend>
      <p className="small muted">
        {tr(
          "Déposez une version de test, sans clé ni donnée de production. Les étudiants vérifiés la récupèrent ici après un engagement de confidentialité : votre réseau reste fermé.",
        )}
      </p>
      <Field
        id="f-asset"
        as="div"
        label={tr("Fichier à tester")}
        optional
        error={f.errors.asset}
        hint={
          program?.asset_name
            ? tr(
                "Fichier en place : {0} ({1}).",
                program.asset_name,
                formatSize(program.asset_size),
              )
            : tr("Firmware, application ou image de conteneur.")
        }
      >
        <FileDrop
          id="f-asset"
          accept={ACCEPT}
          maxMb={50}
          file={file}
          onChange={onFile}
          invalid={!!f.errors.asset}
          prompt={tr("Déposer le fichier")}
        />
      </Field>
      {program?.asset_name && !file && (
        <label className="row small">
          <input
            type="checkbox"
            checked={f.values.remove_asset}
            onChange={(e) => f.set("remove_asset", e.target.checked)}
          />
          <span>{tr("Supprimer le fichier en place")}</span>
        </label>
      )}
      <Field
        id="f-access_notes"
        label={tr("Accès de test")}
        optional
        error={f.errors.access_notes}
        hint={tr(
          "Adresse du bac à sable, clé limitée, limites d’usage. Visible après l’engagement.",
        )}
      >
        <textarea className="input textarea-s" maxLength={2000} {...f.bind("access_notes")} />
      </Field>
    </fieldset>
  );
}
