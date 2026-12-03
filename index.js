const express = require('express');
const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

// Schema (igual ao que você já tem)
const alunoSchema = z.object({
  nome: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  idade: z.number().positive('A idade deve ser um número maior que zero'),
  email: z.string().email('Formato de e-mail inválido'),
  curso: z.string().min(2, 'Informe o nome do curso'),
  telefone: z.string().optional(),
});

// Middleware (igual ao que você já tem)
const validarDados = (schema) => (req, res, next) => {
  const resultado = schema.safeParse(req.body);

  if (!resultado.success) {
    const errosAmigaveis = resultado.error.issues.map((erro) => ({
      campo: erro.path[0],
      mensagem: erro.message,
    }));

    return res.status(400).json({
      erro: 'Falha na validação dos dados',
      detalhes: errosAmigaveis,
    });
  }

  next();
};

// ROTAS (agora com o MySQL)

// Listar todos
app.get('/alunos', async (req, res) => {
  try {
    const listaAlunos = await prisma.aluno.findMany();
    res.status(200).json(listaAlunos);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar alunos no MySQL' });
  }
});

// Cadastrar
app.post('/alunos', validarDados(alunoSchema), async (req, res) => {
  try {
    const novoAluno = await prisma.aluno.create({
      data: req.body,
    });
    res.status(201).json(novoAluno);
  } catch (erro) {
    // P2002 = e-mail duplicado
    if (erro.code === 'P2002') {
      return res.status(400).json({ erro: 'Este e-mail já está cadastrado no banco!' });
    }
    res.status(500).json({ erro: 'Erro ao salvar aluno no MySQL' });
  }
});

// Atualizar
app.put('/alunos/:id', validarDados(alunoSchema), async (req, res) => {
  try {
    const alunoAtualizado = await prisma.aluno.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    res.status(200).json(alunoAtualizado);
  } catch (erro) {
    // P2025 = id não existe
    if (erro.code === 'P2025') {
      return res.status(404).json({ erro: 'Aluno não encontrado' });
    }
    if (erro.code === 'P2002') {
      return res.status(400).json({ erro: 'Este e-mail já está cadastrado no banco!' });
    }
    res.status(500).json({ erro: 'Erro ao atualizar aluno no MySQL' });
  }
});

// Remover
app.delete('/alunos/:id', async (req, res) => {
  try {
    await prisma.aluno.delete({
      where: { id: Number(req.params.id) },
    });
    res.status(200).json({ mensagem: 'Aluno removido do banco!' });
  } catch (erro) {
    if (erro.code === 'P2025') {
      return res.status(404).json({ erro: 'Aluno não encontrado' });
    }
    res.status(500).json({ erro: 'Erro ao remover aluno do MySQL' });
  }
});

app.listen(3000, () => {
  console.log('Servidor rodando na porta 3000');
});