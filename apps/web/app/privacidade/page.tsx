import Link from 'next/link';
import { contactEmail } from '@/lib/legal';

export const metadata = { title: 'Política de privacidade' };

export default function Privacidade() {
  const email = contactEmail();
  return (
    <main className="prose">
      <h1>Política de privacidade</h1>
      <p className="hint">Última atualização: dezembro de 2026.</p>

      <h2>Quem somos</h2>
      <p>
        A Agenda é um serviço de agendamento para profissionais autônomos. Para os dados dos
        clientes agendados, o profissional que usa a Agenda é o controlador, e nós atuamos como
        operadores. Para os dados do próprio profissional (cadastro), nós somos os controladores.
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li>
          <strong>Do cliente que agenda:</strong> nome, telefone, o horário agendado e, se você
          quiser, o e-mail. Nada além disso.
        </li>
        <li>
          <strong>Do profissional:</strong> nome, e-mail e apelido.
        </li>
        <li>
          <strong>Registros técnicos:</strong> endereço IP para limitar abusos e registros de
          mensagens enviadas.
        </li>
      </ul>
      <p>
        <strong>Não coletamos dados de saúde.</strong> Não existe campo para motivo de consulta,
        diagnóstico ou observação clínica, e os lembretes contêm apenas nome, data e hora. Pedimos
        que ninguém registre informações de saúde nos campos livres do sistema.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>Realizar e gerenciar o agendamento (execução do serviço solicitado).</li>
        <li>
          Enviar lembretes do horário, somente se o cliente marcar a opção de aceitar lembretes
          (consentimento). O aceite é registrado com data e hora.
        </li>
        <li>Avisar o profissional por e-mail sobre novos agendamentos e cancelamentos.</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <p>
        Com o profissional escolhido pelo cliente e com os provedores que fazem o serviço funcionar
        (hospedagem, banco de dados e envio de e-mail). Não vendemos dados. Hoje os lembretes são
        enviados pelo próprio WhatsApp do profissional.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto o profissional mantiver a conta ou até o cliente pedir a exclusão. Cópias de
        segurança são mantidas por tempo limitado e com acesso restrito.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção, exclusão dos seus dados, retirar o consentimento para
        lembretes e obter informações sobre o tratamento, conforme a Lei Geral de Proteção de Dados
        (Lei 13.709/2018).{' '}
        {email ? (
          <>
            Escreva para <a href={`mailto:${email}`}>{email}</a>.
          </>
        ) : (
          'Fale com o profissional com quem você agendou, que pode excluir seus dados imediatamente.'
        )}
      </p>

      <p>
        <Link href="/termos">Termos de uso</Link> · <Link href="/">Início</Link>
      </p>
    </main>
  );
}
