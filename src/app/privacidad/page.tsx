import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { PRIVACY_POLICY_VERSION } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Aviso de privacidad" version={PRIVACY_POLICY_VERSION}>
      <section>
        <h2>1. Responsable del tratamiento</h2>
        <p>
          HÁBITAT CAPITAL S.A.S., sociedad constituida en la República del Ecuador, es responsable del tratamiento de los
          datos personales recopilados a través de esta plataforma. [Completar: RUC, domicilio, correo de contacto y
          datos del delegado de protección de datos, si corresponde.]
        </p>
      </section>
      <section>
        <h2>2. Datos que tratamos</h2>
        <ul>
          <li>Identificación y contacto: nombres, correo electrónico, teléfono, ciudad y provincia.</li>
          <li>Información del inmueble: ubicación, características, valor estimado, situación registral y fotografías.</li>
          <li>Documentos: escrituras, certificados, informes municipales, planos y otros que usted entregue.</li>
          <li>Inversionistas: capital disponible, preferencias y experiencia de inversión.</li>
          <li>Registros técnicos de uso y seguridad (fecha de acceso, acciones realizadas).</li>
        </ul>
      </section>
      <section>
        <h2>3. Finalidades</h2>
        <ul>
          <li>Recibir, evaluar y gestionar solicitudes de operaciones inmobiliarias en anticresis.</li>
          <li>Evaluar perfiles de inversionistas y presentarles oportunidades.</li>
          <li>Coordinar la negociación, la revisión jurídica y la formalización de las operaciones.</li>
          <li>Cumplir obligaciones legales y de prevención de lavado de activos que resulten aplicables.</li>
          <li>Enviar comunicaciones comerciales, solo si usted lo autoriza expresamente.</li>
        </ul>
      </section>
      <section>
        <h2>4. Base de legitimación</h2>
        <p>
          Su consentimiento, la ejecución de medidas precontractuales solicitadas por usted y el cumplimiento de
          obligaciones legales, conforme a la Ley Orgánica de Protección de Datos Personales (LOPDP).
        </p>
      </section>
      <section>
        <h2>5. Con quién compartimos sus datos</h2>
        <p>
          Los datos personales de los propietarios (nombres, identificación, contacto, dirección exacta, escrituras y
          documentos personales) <strong>no se publican a los inversionistas</strong>. Las oportunidades se presentan con
          información anonimizada. Solo se comparten datos identificativos con la contraparte cuando existe su
          autorización y es necesario para avanzar en la operación.
        </p>
        <p>
          Utilizamos proveedores tecnológicos (alojamiento y base de datos) que pueden almacenar información fuera del
          Ecuador. [Completar: proveedores, países y garantías aplicables a la transferencia internacional.]
        </p>
      </section>
      <section>
        <h2>6. Conservación</h2>
        <p>
          Conservamos los datos mientras dure la relación y, después, durante los plazos exigidos por la ley o necesarios
          para atender reclamaciones. [Completar: plazos concretos.]
        </p>
      </section>
      <section>
        <h2>7. Sus derechos</h2>
        <p>
          Usted puede ejercer los derechos de acceso, rectificación y actualización, eliminación, oposición, portabilidad
          y suspensión del tratamiento desde la sección «Mi cuenta» de la plataforma o escribiendo a [correo de contacto].
          También puede presentar reclamos ante la Superintendencia de Protección de Datos Personales.
        </p>
      </section>
      <section>
        <h2>8. Seguridad</h2>
        <p>
          Aplicamos control de acceso por roles, almacenamiento privado de documentos, cifrado en tránsito y registro de
          actividades. Ningún sistema es infalible; en caso de una vulneración de seguridad que afecte sus datos, le
          notificaremos conforme a la ley.
        </p>
      </section>
    </LegalPage>
  );
}
