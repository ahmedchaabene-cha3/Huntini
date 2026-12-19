import PasswordForm from "../../components/account/PasswordForm";
import ProfileForm from "../../components/account/ProfileForm";
import { PageHeader } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export default function OrgProfile() {
  useDocumentTitle("Profil de l’organisation");
  return (
    <>
      <PageHeader title="Profil de l’organisation" />
      <ProfileForm organization />
      <PasswordForm />
    </>
  );
}
