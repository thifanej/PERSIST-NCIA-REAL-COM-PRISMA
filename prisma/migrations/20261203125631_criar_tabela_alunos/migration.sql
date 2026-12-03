-- CreateTable
CREATE TABLE `alunos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `idade` INTEGER NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `curso` VARCHAR(100) NOT NULL,
    `telefone` VARCHAR(20) NULL,

    UNIQUE INDEX `alunos_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
