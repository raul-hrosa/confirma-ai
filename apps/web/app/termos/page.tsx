import Link from 'next/link';

export const metadata = { title: 'Termos de uso' };

export default function Termos() {
  return (
    <main className="prose">
      <h1>Termos de uso</h1>
      <p className="hint">Última atualização: dezembro de 2026.</p>

      <h2>O serviço</h2>
      <p>
        A Agenda oferece uma página de agendamento e um painel para profissionais autônomos
        organizarem seus atendimentos e confirmarem a presença dos clientes. Ela não presta o
        serviço agendado: o atendimento é uma relação entre cliente e profissional.
      </p>

      <h2>Responsabilidades do profissional</h2>
      <ul>
        <li>Manter seus dados e horários corretos e cumprir os horários que oferece.</li>
        <li>Usar os dados dos clientes só para o atendimento e atender pedidos de exclusão.</li>
        <li>
          Não registrar dados de saúde, diagnósticos ou observações clínicas no sistema, nem enviar
          mensagens com esse conteúdo.
        </li>
        <li>Enviar lembretes apenas a clientes que aceitaram recebê-los.</li>
      </ul>

      <h2>Responsabilidades do cliente</h2>
      <p>
        Informar nome e telefone corretos e cancelar ou remarcar dentro do prazo definido pelo
        profissional. O link recebido é pessoal: quem o tiver pode alterar o agendamento.
      </p>

      <h2>Disponibilidade e limites</h2>
      <p>
        Fazemos o possível para manter o serviço no ar, mas não garantimos funcionamento
        ininterrupto. Não nos responsabilizamos por faltas, atrasos ou perdas decorrentes do
        atendimento em si.
      </p>

      <h2>Cancelamento da conta</h2>
      <p>
        O profissional pode excluir a conta a qualquer momento em Configurações, o que apaga todos
        os seus dados. Podemos suspender contas usadas de forma abusiva ou ilegal.
      </p>

      <p>
        <Link href="/privacidade">Política de privacidade</Link> · <Link href="/">Início</Link>
      </p>
    </main>
  );
}
