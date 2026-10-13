import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { PRIVACY_POLICY_VERSION } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Términos de uso" };

export default function TermsPage() {
  return (
    <LegalPage title="Términos de uso" version={PRIVACY_POLICY_VERSION}>
      <section>
        <h2>1. Naturaleza del servicio</h2>
        <p>
          HÁBITAT CAPITAL S.A.S. presta servicios de gestión inmobiliaria: captación, levantamiento de información,
          análisis documental, evaluación preliminar, comercialización, coordinación entre las partes y acompañamiento en
          la formalización de operaciones de anticresis.
        </p>
        <p>
          HÁBITAT CAPITAL <strong>no es una entidad financiera</strong>, no realiza intermediación financiera, no capta
          recursos del público, no administra inversiones y no recibe ni custodia el capital de las operaciones. El capital
          se entrega directamente entre el inversionista y el propietario.
        </p>
      </section>
      <section>
        <h2>2. Estados de las solicitudes</h2>
        <p>
          Los estados que se muestran en la plataforma reflejan el avance interno de la gestión. No constituyen una
          aprobación crediticia, una garantía de financiamiento ni una certificación de la situación jurídica del inmueble.
        </p>
      </section>
      <section>
        <h2>3. Oportunidades e interés de los inversionistas</h2>
        <p>
          La información de las oportunidades es preliminar y se basa en datos declarados por los propietarios y en
          revisiones realizadas a la fecha indicada. Registrar interés en una oportunidad no constituye inversión, reserva
          de capital, compromiso contractual ni garantía de rentabilidad. Toda participación está sujeta a evaluación,
          negociación, revisión jurídica y formalización ante notario.
        </p>
      </section>
      <section>
        <h2>4. Comisiones</h2>
        <p>
          HÁBITAT CAPITAL percibe una comisión por su gestión, cuyo porcentaje y condiciones se acuerdan por escrito con
          cada parte antes de la formalización de la operación.
        </p>
      </section>
      <section>
        <h2>5. Representación</h2>
        <p>
          Cuando una parte otorgue un poder a HÁBITAT CAPITAL para representarla en actos notariales, las facultades se
          limitarán a lo expresamente indicado en el poder. HÁBITAT CAPITAL no recibirá dinero en nombre de su
          representado.
        </p>
      </section>
      <section>
        <h2>6. Obligaciones del usuario</h2>
        <ul>
          <li>Proporcionar información veraz y documentos auténticos.</li>
          <li>Mantener la confidencialidad de su contraseña.</li>
          <li>No utilizar la plataforma para fines ilícitos.</li>
        </ul>
      </section>
      <section>
        <h2>7. Legislación aplicable</h2>
        <p>Estos términos se rigen por las leyes de la República del Ecuador. [Completar: jurisdicción y resolución de controversias.]</p>
      </section>
    </LegalPage>
  );
}
