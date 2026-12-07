const express = require('express');
const { z } = require('zod');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

// ===== SCHEMAS ZOD =====
const cursoSchema = z.object({
  nome: z.string().min(2, "O nome do curso deve ter pelo menos 2 caracteres"),
  cargaHoraria: z.number().int().positive("A carga horária deve ser um número inteiro positivo")
});

const alunoSchema = z.object({
  nome: z.string().min(3, "O nome deve ter pelo menos 3 caracteres"),
  idade: z.number().positive("A idade deve ser maior que zero"),
  email: z.string().email("Formato de e-mail inválido"),
  telefone: z.string().optional(),
  cursoId: z.number().int().positive("Informe um ID de curso válido")
});

// ===== MIDDLEWARE =====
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

// ===== HANDLERS DE CURSOS =====
const listarCursos = async (req, res) => {
  try {
    const cursos = await prisma.curso.findMany({
      include: { alunos: true },
    });
    res.status(200).json(cursos);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar cursos no MySQL' });
  }
};

const criarCurso = async (req, res) => {
  try {
    const novoCurso = await prisma.curso.create({
      data: req.body,
    });
    res.status(201).json(novoCurso);
  } catch (erro) {
    // P2002 = curso duplicado
    if (erro.code === 'P2002') {
      return res.status(400).json({ erro: 'Este curso já existe!' });
    }
    res.status(500).json({ erro: 'Erro ao salvar curso no MySQL' });
  }
};

// ===== HANDLERS DE ALUNOS =====
const listarAlunos = async (req, res) => {
  try {
    const listaAlunos = await prisma.aluno.findMany({
      include: { curso: true },
    });
    res.status(200).json(listaAlunos);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar alunos no MySQL' });
  }
};

const buscarAlunoPorId = async (req, res) => {
  try {
    const aluno = await prisma.aluno.findUnique({
      where: { id: Number(req.params.id) },
      include: { curso: true },
    });

    if (!aluno) {
      return res.status(404).json({ erro: 'Aluno não encontrado' });
    }

    res.status(200).json(aluno);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar aluno no MySQL' });
  }
};

const criarAluno = async (req, res) => {
  try {
    const novoAluno = await prisma.aluno.create({
      data: req.body,
      include: { curso: true },
    });
    res.status(201).json(novoAluno);
  } catch (erro) {
    // P2003 = chave estrangeira inválida (cursoId não existe)
    if (erro.code === 'P2003') {
      return res.status(400).json({ erro: 'O cursoId informado não existe!' });
    }
    // P2002 = e-mail duplicado
    if (erro.code === 'P2002') {
      return res.status(400).json({ erro: 'Este e-mail já está cadastrado no banco!' });
    }
    res.status(500).json({ erro: 'Erro ao salvar aluno no MySQL' });
  }
};

const atualizarAluno = async (req, res) => {
  try {
    const alunoAtualizado = await prisma.aluno.update({
      where: { id: Number(req.params.id) },
      data: req.body,
      include: { curso: true },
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
    if (erro.code === 'P2003') {
      return res.status(400).json({ erro: 'O cursoId informado não existe!' });
    }
    res.status(500).json({ erro: 'Erro ao atualizar aluno no MySQL' });
  }
};

const deletarAluno = async (req, res) => {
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
};

// ===== ROTAS =====
app.get('/cursos', listarCursos);
app.post('/cursos', validarDados(cursoSchema), criarCurso);

app.get('/alunos', listarAlunos);
app.get('/alunos/:id', buscarAlunoPorId);
app.post('/alunos', validarDados(alunoSchema), criarAluno);
app.put('/alunos/:id', validarDados(alunoSchema), atualizarAluno);
app.delete('/alunos/:id', deletarAluno);

app.listen(3000, () => {
  console.log('Servidor rodando na porta 3000');
});