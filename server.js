const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

const salas = {};

function gerarCodigo() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

wss.on('connection', (ws) => {
  ws.x = 300;
  ws.y = 300;

  ws.on('message', (msg) => {
    const data = JSON.parse(msg);

    if (data.tipo === 'criar_sala') {
      const codigo = gerarCodigo();
      salas[codigo] = { jogadores: [ws] };
      ws.sala = codigo;
      ws.nome = data.nome;
      ws.skin = data.skin;
      ws.send(JSON.stringify({ tipo: 'sala_criada', codigo }));
    }

    else if (data.tipo === 'entrar_sala') {
      const sala = salas[data.codigo];
      if (!sala) {
        ws.send(JSON.stringify({ tipo: 'erro', msg: 'Sala não encontrada' }));
        return;
      }

      // Avisa o novo jogador sobre quem já está na sala
      sala.jogadores.forEach(j => {
        ws.send(JSON.stringify({
          tipo: 'jogador_entrou',
          nome: j.nome,
          skin: j.skin,
          x: j.x,
          y: j.y
        }));
      });

      sala.jogadores.push(ws);
      ws.sala = data.codigo;
      ws.nome = data.nome;
      ws.skin = data.skin;
      ws.send(JSON.stringify({ tipo: 'entrou_sala', codigo: data.codigo }));

      // Avisa os outros sobre o novo jogador
      sala.jogadores.forEach(j => {
        if (j !== ws) {
          j.send(JSON.stringify({ tipo: 'jogador_entrou', nome: ws.nome, skin: ws.skin, x: ws.x, y: ws.y }));
        }
      });
    }

    else if (data.tipo === 'mover') {
      ws.x = data.x;
      ws.y = data.y;
      const sala = salas[ws.sala];
      if (!sala) return;
      sala.jogadores.forEach(j => {
        if (j !== ws) j.send(JSON.stringify({ tipo: 'mover', nome: ws.nome, x: data.x, y: data.y }));
      });
    }

      else if (data.tipo === 'chat') {
      const sala = salas[ws.sala];
      if (!sala) return;
      sala.jogadores.forEach(j => {
    	 if (j !== ws) j.send(JSON.stringify({ tipo: 'chat', nome: ws.nome, msg: data.msg }));
      });
    }
  });

  ws.on('close', () => {
    const sala = salas[ws.sala];
    if (!sala) return;
    sala.jogadores = sala.jogadores.filter(j => j !== ws);
    sala.jogadores.forEach(j => {
      j.send(JSON.stringify({ tipo: 'jogador_saiu', nome: ws.nome }));
    });
    if (sala.jogadores.length === 0) delete salas[ws.sala];
  });
});

console.log('Servidor rodando na porta 8080');