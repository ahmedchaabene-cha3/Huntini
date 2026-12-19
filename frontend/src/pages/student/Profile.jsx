import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import PasswordForm from "../../components/account/PasswordForm";
import ProfileForm from "../../components/account/ProfileForm";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export default function StudentProfile() {
  useDocumentTitle("Mon profil");
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title="Mon profil"
        actions={
          <Link className="btn btn-secondary" to={`/chercheurs/${user.username}`}>
            Voir mon profil public <ExternalLink size={16} aria-hidden="true" />
          </Link>
        }
      />
      <ProfileForm />
      <PasswordForm />
    </>
  );
}
