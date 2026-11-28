-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         8.4.3 - MySQL Community Server - GPL
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.8.0.6908
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para tiendaonline_crm
CREATE DATABASE IF NOT EXISTS `tiendaonline_crm` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `tiendaonline_crm`;

-- Volcando estructura para tabla tiendaonline_crm.almacenes
CREATE TABLE IF NOT EXISTS `almacenes` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `direccion` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `es_principal` tinyint(1) DEFAULT '0',
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.almacenes: ~5 rows (aproximadamente)
DELETE FROM `almacenes`;
INSERT INTO `almacenes` (`id`, `nombre`, `direccion`, `telefono`, `es_principal`, `activo`, `created_at`) VALUES
	(1, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 03:54:58'),
	(2, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 04:13:52'),
	(3, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 04:28:49'),
	(4, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 04:32:52'),
	(5, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 04:33:03'),
	(6, 'Almacén Principal', NULL, NULL, 1, 1, '2026-05-03 04:35:10');

-- Volcando estructura para tabla tiendaonline_crm.atributos
CREATE TABLE IF NOT EXISTS `atributos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` enum('texto','numero','color','booleano') COLLATE utf8mb4_unicode_ci DEFAULT 'texto',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.atributos: ~10 rows (aproximadamente)
DELETE FROM `atributos`;
INSERT INTO `atributos` (`id`, `nombre`, `tipo`, `created_at`) VALUES
	(1, 'Color', 'color', '2026-05-03 03:54:58'),
	(2, 'Talla', 'texto', '2026-05-03 03:54:58'),
	(3, 'Modelo', 'texto', '2026-05-03 03:54:58'),
	(4, 'RAM', 'texto', '2026-05-03 03:54:58'),
	(5, 'Procesador', 'texto', '2026-05-03 03:54:58'),
	(6, 'Capacidad', 'texto', '2026-05-03 03:54:58'),
	(7, 'Sabor', 'texto', '2026-05-03 03:54:58'),
	(8, 'Peso', 'texto', '2026-05-03 03:54:58'),
	(9, 'Material', 'texto', '2026-05-03 03:54:58'),
	(10, 'Voltaje', 'texto', '2026-05-03 03:54:58');

-- Volcando estructura para tabla tiendaonline_crm.atributo_valores
CREATE TABLE IF NOT EXISTS `atributo_valores` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `atributo_id` int unsigned NOT NULL,
  `valor` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `codigo_hex` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `atributo_id` (`atributo_id`),
  CONSTRAINT `atributo_valores_ibfk_1` FOREIGN KEY (`atributo_id`) REFERENCES `atributos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=205 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.atributo_valores: ~191 rows (aproximadamente)
DELETE FROM `atributo_valores`;
INSERT INTO `atributo_valores` (`id`, `atributo_id`, `valor`, `codigo_hex`) VALUES
	(1, 1, 'Negro', '#000000'),
	(2, 1, 'Blanco', '#FFFFFF'),
	(3, 1, 'Rojo', '#FF0000'),
	(4, 1, 'Azul', '#0000FF'),
	(5, 1, 'Verde', '#008000'),
	(6, 1, 'Gris', '#808080'),
	(7, 1, 'Plateado', '#C0C0C0'),
	(8, 1, 'Dorado', '#FFD700'),
	(9, 1, 'Rosado', '#FFC0CB'),
	(10, 1, 'Amarillo', '#FFFF00'),
	(11, 1, 'Naranja', '#FFA500'),
	(12, 1, 'Marrón', '#8B4513'),
	(13, 2, 'XS', NULL),
	(14, 2, 'S', NULL),
	(15, 2, 'M', NULL),
	(16, 2, 'L', NULL),
	(17, 2, 'XL', NULL),
	(18, 2, 'XXL', NULL),
	(19, 2, 'XXXL', NULL),
	(20, 2, '36', NULL),
	(21, 2, '37', NULL),
	(22, 2, '38', NULL),
	(23, 2, '39', NULL),
	(24, 2, '40', NULL),
	(25, 2, '41', NULL),
	(26, 2, '42', NULL),
	(27, 2, '43', NULL),
	(28, 2, '44', NULL),
	(29, 2, '45', NULL),
	(30, 4, '4GB', NULL),
	(31, 4, '8GB', NULL),
	(32, 4, '16GB', NULL),
	(33, 4, '32GB', NULL),
	(34, 4, '64GB', NULL),
	(35, 1, 'Negro', '#000000'),
	(36, 1, 'Blanco', '#FFFFFF'),
	(37, 1, 'Rojo', '#FF0000'),
	(38, 1, 'Azul', '#0000FF'),
	(39, 1, 'Verde', '#008000'),
	(40, 1, 'Gris', '#808080'),
	(41, 1, 'Plateado', '#C0C0C0'),
	(42, 1, 'Dorado', '#FFD700'),
	(43, 1, 'Rosado', '#FFC0CB'),
	(44, 1, 'Amarillo', '#FFFF00'),
	(45, 1, 'Naranja', '#FFA500'),
	(46, 1, 'Marrón', '#8B4513'),
	(47, 2, 'XS', NULL),
	(48, 2, 'S', NULL),
	(49, 2, 'M', NULL),
	(50, 2, 'L', NULL),
	(51, 2, 'XL', NULL),
	(52, 2, 'XXL', NULL),
	(53, 2, 'XXXL', NULL),
	(54, 2, '36', NULL),
	(55, 2, '37', NULL),
	(56, 2, '38', NULL),
	(57, 2, '39', NULL),
	(58, 2, '40', NULL),
	(59, 2, '41', NULL),
	(60, 2, '42', NULL),
	(61, 2, '43', NULL),
	(62, 2, '44', NULL),
	(63, 2, '45', NULL),
	(64, 4, '4GB', NULL),
	(65, 4, '8GB', NULL),
	(66, 4, '16GB', NULL),
	(67, 4, '32GB', NULL),
	(68, 4, '64GB', NULL),
	(69, 1, 'Negro', '#000000'),
	(70, 1, 'Blanco', '#FFFFFF'),
	(71, 1, 'Rojo', '#FF0000'),
	(72, 1, 'Azul', '#0000FF'),
	(73, 1, 'Verde', '#008000'),
	(74, 1, 'Gris', '#808080'),
	(75, 1, 'Plateado', '#C0C0C0'),
	(76, 1, 'Dorado', '#FFD700'),
	(77, 1, 'Rosado', '#FFC0CB'),
	(78, 1, 'Amarillo', '#FFFF00'),
	(79, 1, 'Naranja', '#FFA500'),
	(80, 1, 'Marrón', '#8B4513'),
	(81, 2, 'XS', NULL),
	(82, 2, 'S', NULL),
	(83, 2, 'M', NULL),
	(84, 2, 'L', NULL),
	(85, 2, 'XL', NULL),
	(86, 2, 'XXL', NULL),
	(87, 2, 'XXXL', NULL),
	(88, 2, '36', NULL),
	(89, 2, '37', NULL),
	(90, 2, '38', NULL),
	(91, 2, '39', NULL),
	(92, 2, '40', NULL),
	(93, 2, '41', NULL),
	(94, 2, '42', NULL),
	(95, 2, '43', NULL),
	(96, 2, '44', NULL),
	(97, 2, '45', NULL),
	(98, 4, '4GB', NULL),
	(99, 4, '8GB', NULL),
	(100, 4, '16GB', NULL),
	(101, 4, '32GB', NULL),
	(102, 4, '64GB', NULL),
	(103, 1, 'Negro', '#000000'),
	(104, 1, 'Blanco', '#FFFFFF'),
	(105, 1, 'Rojo', '#FF0000'),
	(106, 1, 'Azul', '#0000FF'),
	(107, 1, 'Verde', '#008000'),
	(108, 1, 'Gris', '#808080'),
	(109, 1, 'Plateado', '#C0C0C0'),
	(110, 1, 'Dorado', '#FFD700'),
	(111, 1, 'Rosado', '#FFC0CB'),
	(112, 1, 'Amarillo', '#FFFF00'),
	(113, 1, 'Naranja', '#FFA500'),
	(114, 1, 'Marrón', '#8B4513'),
	(115, 2, 'XS', NULL),
	(116, 2, 'S', NULL),
	(117, 2, 'M', NULL),
	(118, 2, 'L', NULL),
	(119, 2, 'XL', NULL),
	(120, 2, 'XXL', NULL),
	(121, 2, 'XXXL', NULL),
	(122, 2, '36', NULL),
	(123, 2, '37', NULL),
	(124, 2, '38', NULL),
	(125, 2, '39', NULL),
	(126, 2, '40', NULL),
	(127, 2, '41', NULL),
	(128, 2, '42', NULL),
	(129, 2, '43', NULL),
	(130, 2, '44', NULL),
	(131, 2, '45', NULL),
	(132, 4, '4GB', NULL),
	(133, 4, '8GB', NULL),
	(134, 4, '16GB', NULL),
	(135, 4, '32GB', NULL),
	(136, 4, '64GB', NULL),
	(137, 1, 'Negro', '#000000'),
	(138, 1, 'Blanco', '#FFFFFF'),
	(139, 1, 'Rojo', '#FF0000'),
	(140, 1, 'Azul', '#0000FF'),
	(141, 1, 'Verde', '#008000'),
	(142, 1, 'Gris', '#808080'),
	(143, 1, 'Plateado', '#C0C0C0'),
	(144, 1, 'Dorado', '#FFD700'),
	(145, 1, 'Rosado', '#FFC0CB'),
	(146, 1, 'Amarillo', '#FFFF00'),
	(147, 1, 'Naranja', '#FFA500'),
	(148, 1, 'Marrón', '#8B4513'),
	(149, 2, 'XS', NULL),
	(150, 2, 'S', NULL),
	(151, 2, 'M', NULL),
	(152, 2, 'L', NULL),
	(153, 2, 'XL', NULL),
	(154, 2, 'XXL', NULL),
	(155, 2, 'XXXL', NULL),
	(156, 2, '36', NULL),
	(157, 2, '37', NULL),
	(158, 2, '38', NULL),
	(159, 2, '39', NULL),
	(160, 2, '40', NULL),
	(161, 2, '41', NULL),
	(162, 2, '42', NULL),
	(163, 2, '43', NULL),
	(164, 2, '44', NULL),
	(165, 2, '45', NULL),
	(166, 4, '4GB', NULL),
	(167, 4, '8GB', NULL),
	(168, 4, '16GB', NULL),
	(169, 4, '32GB', NULL),
	(170, 4, '64GB', NULL),
	(171, 1, 'Negro', '#000000'),
	(172, 1, 'Blanco', '#FFFFFF'),
	(173, 1, 'Rojo', '#FF0000'),
	(174, 1, 'Azul', '#0000FF'),
	(175, 1, 'Verde', '#008000'),
	(176, 1, 'Gris', '#808080'),
	(177, 1, 'Plateado', '#C0C0C0'),
	(178, 1, 'Dorado', '#FFD700'),
	(179, 1, 'Rosado', '#FFC0CB'),
	(180, 1, 'Amarillo', '#FFFF00'),
	(181, 1, 'Naranja', '#FFA500'),
	(182, 1, 'Marrón', '#8B4513'),
	(183, 2, 'XS', NULL),
	(184, 2, 'S', NULL),
	(185, 2, 'M', NULL),
	(186, 2, 'L', NULL),
	(187, 2, 'XL', NULL),
	(188, 2, 'XXL', NULL),
	(189, 2, 'XXXL', NULL),
	(190, 2, '36', NULL),
	(191, 2, '37', NULL),
	(192, 2, '38', NULL),
	(193, 2, '39', NULL),
	(194, 2, '40', NULL),
	(195, 2, '41', NULL),
	(196, 2, '42', NULL),
	(197, 2, '43', NULL),
	(198, 2, '44', NULL),
	(199, 2, '45', NULL),
	(200, 4, '4GB', NULL),
	(201, 4, '8GB', NULL),
	(202, 4, '16GB', NULL),
	(203, 4, '32GB', NULL),
	(204, 4, '64GB', NULL);

-- Volcando estructura para tabla tiendaonline_crm.categorias
CREATE TABLE IF NOT EXISTS `categorias` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `imagen_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `parent_id` int unsigned DEFAULT NULL,
  `orden` int unsigned DEFAULT '0',
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `parent_id` (`parent_id`),
  CONSTRAINT `categorias_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `categorias` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=169 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.categorias: ~28 rows (aproximadamente)
DELETE FROM `categorias`;
INSERT INTO `categorias` (`id`, `nombre`, `slug`, `descripcion`, `imagen_url`, `parent_id`, `orden`, `activo`, `created_at`, `updated_at`) VALUES
	(1, 'Electrónica', 'electronica', 'Computadoras, smartphones y tecnología', NULL, NULL, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(2, 'Abarrotes', 'abarrotes', 'Productos de primera necesidad', NULL, NULL, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(3, 'Pastelería y Panadería', 'pasteleria-panaderia', 'Productos de repostería y pastelería', NULL, NULL, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(4, 'Ropa y Vestimenta', 'ropa-vestimenta', 'Prendas de vestir para toda la familia', NULL, NULL, 4, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(5, 'Calzado', 'calzado', 'Zapatos, zapatillas y sandalias', NULL, NULL, 5, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(6, 'Hogar y Decoración', 'hogar-decoracion', 'Artículos para el hogar', NULL, NULL, 6, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(7, 'Deportes', 'deportes', 'Artículos y ropa deportiva', NULL, NULL, 7, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(8, 'Computadoras y Laptops', 'computadoras-laptops', NULL, NULL, 1, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(9, 'Smartphones', 'smartphones', NULL, NULL, 1, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(10, 'Tablets', 'tablets', NULL, NULL, 1, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(11, 'Accesorios Tech', 'accesorios-tech', NULL, NULL, 1, 4, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(12, 'Audio y Sonido', 'audio-sonido', NULL, NULL, 1, 5, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(13, 'Lácteos', 'lacteos', NULL, NULL, 2, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(14, 'Granos y Cereales', 'granos-cereales', NULL, NULL, 2, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(15, 'Snacks y Galletas', 'snacks-galletas', NULL, NULL, 2, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(16, 'Bebidas', 'bebidas', NULL, NULL, 2, 4, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(17, 'Limpieza del Hogar', 'limpieza-hogar', NULL, NULL, 2, 5, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(18, 'Tortas y Pasteles', 'tortas-pasteles', NULL, NULL, 3, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(19, 'Panes Artesanales', 'panes-artesanales', NULL, NULL, 3, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(20, 'Galletas y Brownies', 'galletas-brownies', NULL, NULL, 3, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(21, 'Camisas y Polos', 'camisas-polos', NULL, NULL, 4, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(22, 'Pantalones y Jeans', 'pantalones-jeans', NULL, NULL, 4, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(23, 'Ropa Interior', 'ropa-interior', NULL, NULL, 4, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(24, 'Ropa de Niños', 'ropa-ninos', NULL, NULL, 4, 4, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(25, 'Zapatillas Deportivas', 'zapatillas-deportivas', NULL, NULL, 5, 1, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(26, 'Zapatos Formales', 'zapatos-formales', NULL, NULL, 5, 2, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(27, 'Sandalias', 'sandalias', NULL, NULL, 5, 3, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(28, 'Botas', 'botas', NULL, NULL, 5, 4, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58');

-- Volcando estructura para tabla tiendaonline_crm.clientes
CREATE TABLE IF NOT EXISTS `clientes` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo` enum('persona','empresa') COLLATE utf8mb4_unicode_ci DEFAULT 'persona',
  `nombres` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `apellidos` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `razon_social` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ruc_nit_dni` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono2` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `direccion` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ciudad` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pais` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'Perú',
  `fecha_nacimiento` date DEFAULT NULL,
  `genero` enum('M','F','otro') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notas` text COLLATE utf8mb4_unicode_ci,
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`),
  UNIQUE KEY `ruc_nit_dni` (`ruc_nit_dni`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.clientes: ~1 rows (aproximadamente)
DELETE FROM `clientes`;
INSERT INTO `clientes` (`id`, `codigo`, `tipo`, `nombres`, `apellidos`, `razon_social`, `ruc_nit_dni`, `email`, `password_hash`, `telefono`, `telefono2`, `direccion`, `ciudad`, `pais`, `fecha_nacimiento`, `genero`, `foto_url`, `notas`, `activo`, `created_at`, `updated_at`) VALUES
	(1, 'CLI-DEMO', 'persona', 'Juan', 'García', NULL, NULL, 'cliente@demo.com', '$2a$10$lA7Z5wOOtQIkb1UvVdx/5eDSPHr/t2OMnRHaJrMP42TLQ68iB/6P2', '999888777', NULL, NULL, NULL, 'Perú', NULL, NULL, NULL, NULL, 1, '2026-05-04 06:06:28', '2026-05-04 06:16:13');

-- Volcando estructura para tabla tiendaonline_crm.configuracion
CREATE TABLE IF NOT EXISTS `configuracion` (
  `clave` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `valor` text COLLATE utf8mb4_unicode_ci,
  `descripcion` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo` enum('texto','numero','booleano','json') COLLATE utf8mb4_unicode_ci DEFAULT 'texto',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.configuracion: ~12 rows (aproximadamente)
DELETE FROM `configuracion`;
INSERT INTO `configuracion` (`clave`, `valor`, `descripcion`, `tipo`, `updated_at`) VALUES
	('compra_prefijo', 'OC', 'Prefijo para órdenes de compra', 'texto', '2026-05-03 03:54:58'),
	('impuesto_nombre', 'IGV', 'Nombre del impuesto', 'texto', '2026-05-03 03:54:58'),
	('impuesto_porcentaje', '18', '% de impuesto por defecto', 'numero', '2026-05-03 03:54:58'),
	('pedido_prefijo', 'PED', 'Prefijo para números de pedido', 'texto', '2026-05-03 03:54:58'),
	('stock_alerta_minimo', '5', 'Stock mínimo para alertas', 'numero', '2026-05-03 03:54:58'),
	('tienda_email', 'info@tiendaonline.com', 'Email de contacto', 'texto', '2026-05-03 03:54:58'),
	('tienda_logo', '/uploads/general/logo.png', 'Ruta del logo', 'texto', '2026-05-03 03:54:58'),
	('tienda_moneda', 'PEN', 'Moneda principal (ISO 4217)', 'texto', '2026-05-03 03:54:58'),
	('tienda_moneda_simbolo', 'S/', 'Símbolo de la moneda', 'texto', '2026-05-03 03:54:58'),
	('tienda_nombre', 'Mi Tienda Online', 'Nombre de la tienda', 'texto', '2026-05-03 03:54:58'),
	('tienda_pais', 'Perú', 'País de operación', 'texto', '2026-05-03 03:54:58'),
	('tienda_telefono', '+51 999 999 999', 'Teléfono de contacto', 'texto', '2026-05-03 03:54:58');

-- Volcando estructura para tabla tiendaonline_crm.cupones
CREATE TABLE IF NOT EXISTS `cupones` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo` enum('porcentaje','monto_fijo','envio_gratis') COLLATE utf8mb4_unicode_ci DEFAULT 'porcentaje',
  `valor` decimal(12,2) DEFAULT '0.00',
  `minimo_compra` decimal(12,2) DEFAULT '0.00',
  `usos_maximos` int unsigned DEFAULT '0',
  `usos_actuales` int unsigned DEFAULT '0',
  `activo` tinyint(1) DEFAULT '1',
  `fecha_inicio` date DEFAULT NULL,
  `fecha_fin` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.cupones: ~0 rows (aproximadamente)
DELETE FROM `cupones`;

-- Volcando estructura para tabla tiendaonline_crm.inventario
CREATE TABLE IF NOT EXISTS `inventario` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `producto_id` int unsigned DEFAULT NULL,
  `variante_id` int unsigned DEFAULT NULL,
  `almacen_id` int unsigned NOT NULL,
  `stock_actual` decimal(12,3) DEFAULT '0.000',
  `stock_minimo` decimal(12,3) DEFAULT '0.000',
  `stock_maximo` decimal(12,3) DEFAULT NULL,
  `ubicacion` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `producto_id` (`producto_id`),
  KEY `variante_id` (`variante_id`),
  KEY `almacen_id` (`almacen_id`),
  CONSTRAINT `inventario_ibfk_1` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `inventario_ibfk_2` FOREIGN KEY (`variante_id`) REFERENCES `producto_variantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `inventario_ibfk_3` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.inventario: ~8 rows (aproximadamente)
DELETE FROM `inventario`;
INSERT INTO `inventario` (`id`, `producto_id`, `variante_id`, `almacen_id`, `stock_actual`, `stock_minimo`, `stock_maximo`, `ubicacion`, `updated_at`) VALUES
	(1, 1, NULL, 1, 15.000, 5.000, NULL, NULL, '2026-05-03 04:28:50'),
	(2, 3, NULL, 1, 30.000, 5.000, NULL, NULL, '2026-05-03 04:32:52'),
	(3, 6, NULL, 1, 50.000, 5.000, NULL, NULL, '2026-05-03 04:33:04'),
	(4, 10, NULL, 1, 200.000, 5.000, NULL, NULL, '2026-05-03 04:35:10'),
	(5, 11, NULL, 1, 150.000, 5.000, NULL, NULL, '2026-05-03 04:35:10'),
	(6, 12, NULL, 1, 10.000, 5.000, NULL, NULL, '2026-05-03 04:35:10'),
	(7, 13, NULL, 1, 80.000, 5.000, NULL, NULL, '2026-05-03 04:35:10'),
	(8, 14, NULL, 1, 40.000, 5.000, NULL, NULL, '2026-05-03 04:35:10');

-- Volcando estructura para tabla tiendaonline_crm.marcas
CREATE TABLE IF NOT EXISTS `marcas` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logo_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=121 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.marcas: ~20 rows (aproximadamente)
DELETE FROM `marcas`;
INSERT INTO `marcas` (`id`, `nombre`, `slug`, `logo_url`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES
	(1, 'Apple', 'apple', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(2, 'Samsung', 'samsung', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(3, 'Lenovo', 'lenovo', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(4, 'HP', 'hp', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(5, 'Dell', 'dell', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(6, 'Asus', 'asus', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(7, 'Acer', 'acer', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(8, 'Sony', 'sony', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(9, 'LG', 'lg', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(10, 'Nike', 'nike', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(11, 'Adidas', 'adidas', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(12, 'Reebok', 'reebok', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(13, 'Puma', 'puma', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(14, 'New Balance', 'new-balance', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(15, 'Bata', 'bata', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(16, 'Gloria', 'gloria', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(17, 'Nestlé', 'nestle', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(18, 'Laive', 'laive', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(19, 'Milo', 'milo', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58'),
	(20, 'Genérico', 'generico', NULL, NULL, 1, '2026-05-03 03:54:58', '2026-05-03 03:54:58');

-- Volcando estructura para tabla tiendaonline_crm.movimientos_stock
CREATE TABLE IF NOT EXISTS `movimientos_stock` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `inventario_id` int unsigned NOT NULL,
  `tipo` enum('entrada','salida','ajuste','devolucion','transferencia') COLLATE utf8mb4_unicode_ci NOT NULL,
  `cantidad` decimal(12,3) NOT NULL,
  `stock_anterior` decimal(12,3) NOT NULL,
  `stock_nuevo` decimal(12,3) NOT NULL,
  `precio_unitario` decimal(12,2) DEFAULT NULL,
  `referencia_tipo` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `referencia_id` int unsigned DEFAULT NULL,
  `observacion` text COLLATE utf8mb4_unicode_ci,
  `usuario_id` int unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `inventario_id` (`inventario_id`),
  CONSTRAINT `movimientos_stock_ibfk_1` FOREIGN KEY (`inventario_id`) REFERENCES `inventario` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.movimientos_stock: ~5 rows (aproximadamente)
DELETE FROM `movimientos_stock`;
INSERT INTO `movimientos_stock` (`id`, `inventario_id`, `tipo`, `cantidad`, `stock_anterior`, `stock_nuevo`, `precio_unitario`, `referencia_tipo`, `referencia_id`, `observacion`, `usuario_id`, `created_at`) VALUES
	(1, 4, 'entrada', 200.000, 0.000, 200.000, NULL, NULL, NULL, 'Stock inicial setup', NULL, '2026-05-03 04:35:10'),
	(2, 5, 'entrada', 150.000, 0.000, 150.000, NULL, NULL, NULL, 'Stock inicial setup', NULL, '2026-05-03 04:35:10'),
	(3, 6, 'entrada', 10.000, 0.000, 10.000, NULL, NULL, NULL, 'Stock inicial setup', NULL, '2026-05-03 04:35:10'),
	(4, 7, 'entrada', 80.000, 0.000, 80.000, NULL, NULL, NULL, 'Stock inicial setup', NULL, '2026-05-03 04:35:10'),
	(5, 8, 'entrada', 40.000, 0.000, 40.000, NULL, NULL, NULL, 'Stock inicial setup', NULL, '2026-05-03 04:35:10');

-- Volcando estructura para tabla tiendaonline_crm.ordenes_compra
CREATE TABLE IF NOT EXISTS `ordenes_compra` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `numero` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `proveedor_id` int unsigned DEFAULT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `almacen_id` int unsigned DEFAULT NULL,
  `estado` enum('borrador','enviada','recibida_parcial','recibida','cancelada') COLLATE utf8mb4_unicode_ci DEFAULT 'borrador',
  `total` decimal(12,2) DEFAULT '0.00',
  `notas` text COLLATE utf8mb4_unicode_ci,
  `fecha_esperada` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `numero` (`numero`),
  KEY `proveedor_id` (`proveedor_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `almacen_id` (`almacen_id`),
  CONSTRAINT `ordenes_compra_ibfk_1` FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ordenes_compra_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ordenes_compra_ibfk_3` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.ordenes_compra: ~0 rows (aproximadamente)
DELETE FROM `ordenes_compra`;

-- Volcando estructura para tabla tiendaonline_crm.orden_compra_items
CREATE TABLE IF NOT EXISTS `orden_compra_items` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `orden_id` int unsigned NOT NULL,
  `producto_id` int unsigned DEFAULT NULL,
  `variante_id` int unsigned DEFAULT NULL,
  `cantidad_pedida` decimal(12,3) NOT NULL,
  `cantidad_recibida` decimal(12,3) DEFAULT '0.000',
  `precio_unitario` decimal(12,2) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `orden_id` (`orden_id`),
  KEY `producto_id` (`producto_id`),
  KEY `variante_id` (`variante_id`),
  CONSTRAINT `orden_compra_items_ibfk_1` FOREIGN KEY (`orden_id`) REFERENCES `ordenes_compra` (`id`) ON DELETE CASCADE,
  CONSTRAINT `orden_compra_items_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE SET NULL,
  CONSTRAINT `orden_compra_items_ibfk_3` FOREIGN KEY (`variante_id`) REFERENCES `producto_variantes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.orden_compra_items: ~0 rows (aproximadamente)
DELETE FROM `orden_compra_items`;

-- Volcando estructura para tabla tiendaonline_crm.pedidos
CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `numero` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cliente_id` int unsigned DEFAULT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `almacen_id` int unsigned DEFAULT NULL,
  `estado` enum('borrador','confirmado','en_proceso','enviado','entregado','cancelado','devuelto') COLLATE utf8mb4_unicode_ci DEFAULT 'borrador',
  `tipo_venta` enum('tienda','online','telefono','delivery') COLLATE utf8mb4_unicode_ci DEFAULT 'tienda',
  `subtotal` decimal(12,2) DEFAULT '0.00',
  `descuento_pct` decimal(5,2) DEFAULT '0.00',
  `descuento_monto` decimal(12,2) DEFAULT '0.00',
  `impuesto_monto` decimal(12,2) DEFAULT '0.00',
  `costo_envio` decimal(12,2) DEFAULT '0.00',
  `total` decimal(12,2) DEFAULT '0.00',
  `moneda` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT 'PEN',
  `metodo_pago` enum('efectivo','tarjeta','transferencia','yape','plin','credito','otro') COLLATE utf8mb4_unicode_ci DEFAULT 'efectivo',
  `estado_pago` enum('pendiente','pagado','parcial','anulado') COLLATE utf8mb4_unicode_ci DEFAULT 'pendiente',
  `direccion_envio` text COLLATE utf8mb4_unicode_ci,
  `notas` text COLLATE utf8mb4_unicode_ci,
  `fecha_entrega` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `numero` (`numero`),
  KEY `cliente_id` (`cliente_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `almacen_id` (`almacen_id`),
  CONSTRAINT `pedidos_ibfk_1` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pedidos_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pedidos_ibfk_3` FOREIGN KEY (`almacen_id`) REFERENCES `almacenes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.pedidos: ~0 rows (aproximadamente)
DELETE FROM `pedidos`;

-- Volcando estructura para tabla tiendaonline_crm.pedido_historial
CREATE TABLE IF NOT EXISTS `pedido_historial` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pedido_id` int unsigned NOT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `estado_antes` varchar(30) DEFAULT NULL,
  `estado_despues` varchar(30) DEFAULT NULL,
  `pago_antes` varchar(30) DEFAULT NULL,
  `pago_despues` varchar(30) DEFAULT NULL,
  `observacion` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pedido_id` (`pedido_id`),
  CONSTRAINT `pedido_historial_ibfk_1` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla tiendaonline_crm.pedido_historial: ~0 rows (aproximadamente)
DELETE FROM `pedido_historial`;

-- Volcando estructura para tabla tiendaonline_crm.pedido_items
CREATE TABLE IF NOT EXISTS `pedido_items` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `pedido_id` int unsigned NOT NULL,
  `producto_id` int unsigned DEFAULT NULL,
  `variante_id` int unsigned DEFAULT NULL,
  `nombre_producto` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sku` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cantidad` decimal(12,3) NOT NULL,
  `precio_unitario` decimal(12,2) NOT NULL,
  `descuento_pct` decimal(5,2) DEFAULT '0.00',
  `precio_final` decimal(12,2) NOT NULL,
  `impuesto_pct` decimal(5,2) DEFAULT '0.00',
  `subtotal` decimal(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `pedido_id` (`pedido_id`),
  KEY `producto_id` (`producto_id`),
  KEY `variante_id` (`variante_id`),
  CONSTRAINT `pedido_items_ibfk_1` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `pedido_items_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE SET NULL,
  CONSTRAINT `pedido_items_ibfk_3` FOREIGN KEY (`variante_id`) REFERENCES `producto_variantes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.pedido_items: ~0 rows (aproximadamente)
DELETE FROM `pedido_items`;

-- Volcando estructura para tabla tiendaonline_crm.pedido_notas
CREATE TABLE IF NOT EXISTS `pedido_notas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pedido_id` int unsigned NOT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `tipo` enum('interna','cliente','sistema') DEFAULT 'interna',
  `contenido` text NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pedido_id` (`pedido_id`),
  CONSTRAINT `pedido_notas_ibfk_1` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla tiendaonline_crm.pedido_notas: ~0 rows (aproximadamente)
DELETE FROM `pedido_notas`;

-- Volcando estructura para tabla tiendaonline_crm.productos
CREATE TABLE IF NOT EXISTS `productos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `codigo_barras` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nombre` varchar(250) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(250) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `descripcion_corta` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `categoria_id` int unsigned NOT NULL,
  `marca_id` int unsigned DEFAULT NULL,
  `unidad_id` int unsigned DEFAULT NULL,
  `precio_costo` decimal(12,2) DEFAULT '0.00',
  `precio_venta` decimal(12,2) NOT NULL DEFAULT '0.00',
  `precio_oferta` decimal(12,2) DEFAULT NULL,
  `impuesto_pct` decimal(5,2) DEFAULT '0.00',
  `tiene_variantes` tinyint(1) DEFAULT '0',
  `imagen_principal` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `peso_kg` decimal(8,3) DEFAULT NULL,
  `requiere_receta` tinyint(1) DEFAULT '0',
  `es_perecedero` tinyint(1) DEFAULT '0',
  `activo` tinyint(1) DEFAULT '1',
  `destacado` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`),
  UNIQUE KEY `slug` (`slug`),
  UNIQUE KEY `codigo_barras` (`codigo_barras`),
  KEY `categoria_id` (`categoria_id`),
  KEY `marca_id` (`marca_id`),
  KEY `unidad_id` (`unidad_id`),
  CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`),
  CONSTRAINT `productos_ibfk_2` FOREIGN KEY (`marca_id`) REFERENCES `marcas` (`id`) ON DELETE SET NULL,
  CONSTRAINT `productos_ibfk_3` FOREIGN KEY (`unidad_id`) REFERENCES `unidades_medida` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.productos: ~8 rows (aproximadamente)
DELETE FROM `productos`;
INSERT INTO `productos` (`id`, `codigo`, `codigo_barras`, `nombre`, `slug`, `descripcion`, `descripcion_corta`, `categoria_id`, `marca_id`, `unidad_id`, `precio_costo`, `precio_venta`, `precio_oferta`, `impuesto_pct`, `tiene_variantes`, `imagen_principal`, `peso_kg`, `requiere_receta`, `es_perecedero`, `activo`, `destacado`, `created_at`, `updated_at`) VALUES
	(1, 'ELEC-001', NULL, 'Laptop HP 15.6" Core i5', 'laptop-hp-156-core-i5', NULL, 'Laptop HP con procesador Intel Core i5, 8GB RAM, 256GB SSD, pantalla 15.6"', 1, 4, 4, 1800.00, 2499.00, 2199.00, 0.00, 0, NULL, NULL, 0, 0, 1, 1, '2026-05-03 04:28:50', '2026-05-03 04:28:50'),
	(3, 'ELEC-002', NULL, 'Smartphone Samsung Galaxy A54', 'smartphone-samsung-a54', NULL, 'Samsung Galaxy A54 5G, 128GB, cámara 50MP, batería 5000mAh', 1, 2, 4, 850.00, 1299.00, NULL, 0.00, 0, NULL, NULL, 0, 0, 1, 1, '2026-05-03 04:32:52', '2026-05-03 04:32:52'),
	(6, 'ELEC-003', NULL, 'Audífonos Bluetooth JBL Tune 510BT', 'audifonos-jbl-tune-510bt', NULL, 'Audífonos inalámbricos JBL, 40h batería, plegables', 1, NULL, 4, 120.00, 199.00, 159.00, 0.00, 0, NULL, NULL, 0, 0, 1, 0, '2026-05-03 04:33:04', '2026-05-03 04:33:04'),
	(10, 'ABAR-001', NULL, 'Arroz Costeño Extra 5kg', 'arroz-costeno-extra-5kg', NULL, 'Arroz Costeño Extra calidad superior, bolsa 5kg', 2, NULL, 4, 18.00, 24.90, NULL, 0.00, 0, NULL, NULL, 0, 0, 1, 0, '2026-05-03 04:35:10', '2026-05-03 04:35:10'),
	(11, 'ABAR-002', NULL, 'Aceite Vegetal Primor 1L', 'aceite-vegetal-primor-1l', NULL, 'Aceite vegetal Primor 100% vegetal, botella 1 litro', 2, NULL, 4, 8.00, 11.50, 9.90, 0.00, 0, NULL, NULL, 0, 0, 1, 0, '2026-05-03 04:35:10', '2026-05-03 04:35:10'),
	(12, 'PAST-001', NULL, 'Torta de Chocolate Premium', 'torta-chocolate-premium', NULL, 'Torta artesanal de chocolate, 12 porciones, pedido 24h anticipación', 3, NULL, 4, 45.00, 85.00, NULL, 0.00, 0, NULL, NULL, 0, 0, 1, 1, '2026-05-03 04:35:10', '2026-05-03 04:35:10'),
	(13, 'VEST-001', NULL, 'Polo Cuello Redondo Clásico', 'polo-cuello-redondo-clasico', NULL, 'Polo algodón 100%, tallas S, M, L, XL, varios colores', 4, NULL, 4, 18.00, 35.00, 29.00, 0.00, 0, NULL, NULL, 0, 0, 1, 1, '2026-05-03 04:35:10', '2026-05-03 04:35:10'),
	(14, 'CALZ-001', NULL, 'Zapatillas Running Air Sport', 'zapatillas-running-air-sport', NULL, 'Zapatillas deportivas running, suela amortiguadora, tallas 38-44', 5, 10, 4, 150.00, 299.00, 249.00, 0.00, 0, NULL, NULL, 0, 0, 1, 1, '2026-05-03 04:35:10', '2026-05-03 04:35:10');

-- Volcando estructura para tabla tiendaonline_crm.producto_imagenes
CREATE TABLE IF NOT EXISTS `producto_imagenes` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `producto_id` int unsigned NOT NULL,
  `url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `alt_text` varchar(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `orden` int unsigned DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `producto_id` (`producto_id`),
  CONSTRAINT `producto_imagenes_ibfk_1` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.producto_imagenes: ~0 rows (aproximadamente)
DELETE FROM `producto_imagenes`;

-- Volcando estructura para tabla tiendaonline_crm.producto_variantes
CREATE TABLE IF NOT EXISTS `producto_variantes` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `producto_id` int unsigned NOT NULL,
  `sku_variante` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `codigo_barras` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio_costo` decimal(12,2) DEFAULT NULL,
  `precio_venta` decimal(12,2) DEFAULT NULL,
  `precio_oferta` decimal(12,2) DEFAULT NULL,
  `imagen_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku_variante` (`sku_variante`),
  KEY `producto_id` (`producto_id`),
  CONSTRAINT `producto_variantes_ibfk_1` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.producto_variantes: ~0 rows (aproximadamente)
DELETE FROM `producto_variantes`;

-- Volcando estructura para tabla tiendaonline_crm.proveedores
CREATE TABLE IF NOT EXISTS `proveedores` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nombre` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ruc_nit` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `direccion` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contacto_nombre` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notas` text COLLATE utf8mb4_unicode_ci,
  `activo` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.proveedores: ~0 rows (aproximadamente)
DELETE FROM `proveedores`;

-- Volcando estructura para tabla tiendaonline_crm.unidades_medida
CREATE TABLE IF NOT EXISTS `unidades_medida` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `abreviatura` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.unidades_medida: ~57 rows (aproximadamente)
DELETE FROM `unidades_medida`;
INSERT INTO `unidades_medida` (`id`, `nombre`, `abreviatura`) VALUES
	(1, 'Pieza', 'Pza'),
	(2, 'Kilogramo', 'Kg'),
	(3, 'Litro', 'Lt'),
	(4, 'Unidad', 'Und'),
	(5, 'Par', 'Par'),
	(6, 'Docena', 'Doc'),
	(7, 'Caja', 'Cja'),
	(8, 'Paquete', 'Paq'),
	(9, 'Metro', 'Mt'),
	(10, 'Gramo', 'Gr'),
	(11, 'Pieza', 'Pza'),
	(12, 'Kilogramo', 'Kg'),
	(13, 'Litro', 'Lt'),
	(14, 'Unidad', 'Und'),
	(15, 'Par', 'Par'),
	(16, 'Docena', 'Doc'),
	(17, 'Caja', 'Cja'),
	(18, 'Paquete', 'Paq'),
	(19, 'Metro', 'Mt'),
	(20, 'Gramo', 'Gr'),
	(21, 'Pieza', 'Pza'),
	(22, 'Kilogramo', 'Kg'),
	(23, 'Litro', 'Lt'),
	(24, 'Unidad', 'Und'),
	(25, 'Par', 'Par'),
	(26, 'Docena', 'Doc'),
	(27, 'Caja', 'Cja'),
	(28, 'Paquete', 'Paq'),
	(29, 'Metro', 'Mt'),
	(30, 'Gramo', 'Gr'),
	(31, 'Pieza', 'Pza'),
	(32, 'Kilogramo', 'Kg'),
	(33, 'Litro', 'Lt'),
	(34, 'Unidad', 'Und'),
	(35, 'Par', 'Par'),
	(36, 'Docena', 'Doc'),
	(37, 'Caja', 'Cja'),
	(38, 'Paquete', 'Paq'),
	(39, 'Metro', 'Mt'),
	(40, 'Gramo', 'Gr'),
	(41, 'Pieza', 'Pza'),
	(42, 'Kilogramo', 'Kg'),
	(43, 'Litro', 'Lt'),
	(44, 'Unidad', 'Und'),
	(45, 'Par', 'Par'),
	(46, 'Docena', 'Doc'),
	(47, 'Caja', 'Cja'),
	(48, 'Paquete', 'Paq'),
	(49, 'Metro', 'Mt'),
	(50, 'Gramo', 'Gr'),
	(51, 'Pieza', 'Pza'),
	(52, 'Kilogramo', 'Kg'),
	(53, 'Litro', 'Lt'),
	(54, 'Unidad', 'Und'),
	(55, 'Par', 'Par'),
	(56, 'Docena', 'Doc'),
	(57, 'Caja', 'Cja'),
	(58, 'Paquete', 'Paq'),
	(59, 'Metro', 'Mt'),
	(60, 'Gramo', 'Gr');

-- Volcando estructura para tabla tiendaonline_crm.usuarios
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol` enum('admin','vendedor','almacenero','supervisor') COLLATE utf8mb4_unicode_ci DEFAULT 'vendedor',
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `ultimo_acceso` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.usuarios: ~1 rows (aproximadamente)
DELETE FROM `usuarios`;
INSERT INTO `usuarios` (`id`, `nombre`, `email`, `password_hash`, `rol`, `foto_url`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES
	(1, 'Administrador', 'admin@tiendaonline.com', '$2a$10$S.TKLjWG5l8meX8D8WCiXeWZHjrShE9IrKUMkThMTgzCW7ge3714i', 'admin', NULL, 1, '2026-05-04 06:31:56', '2026-05-03 03:54:58', '2026-05-04 06:31:56');

-- Volcando estructura para tabla tiendaonline_crm.valoraciones
CREATE TABLE IF NOT EXISTS `valoraciones` (
  `id` int NOT NULL AUTO_INCREMENT,
  `producto_id` int unsigned NOT NULL,
  `cliente_id` int unsigned NOT NULL,
  `pedido_id` int unsigned DEFAULT NULL,
  `puntuacion` tinyint NOT NULL,
  `titulo` varchar(120) DEFAULT NULL,
  `comentario` text,
  `estado` enum('pendiente','aprobada','rechazada') DEFAULT 'pendiente',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_val` (`producto_id`,`cliente_id`),
  CONSTRAINT `valoraciones_ibfk_1` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `valoraciones_chk_1` CHECK ((`puntuacion` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla tiendaonline_crm.valoraciones: ~0 rows (aproximadamente)
DELETE FROM `valoraciones`;

-- Volcando estructura para tabla tiendaonline_crm.variante_atributos
CREATE TABLE IF NOT EXISTS `variante_atributos` (
  `variante_id` int unsigned NOT NULL,
  `atributo_valor_id` int unsigned NOT NULL,
  PRIMARY KEY (`variante_id`,`atributo_valor_id`),
  KEY `atributo_valor_id` (`atributo_valor_id`),
  CONSTRAINT `variante_atributos_ibfk_1` FOREIGN KEY (`variante_id`) REFERENCES `producto_variantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `variante_atributos_ibfk_2` FOREIGN KEY (`atributo_valor_id`) REFERENCES `atributo_valores` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla tiendaonline_crm.variante_atributos: ~0 rows (aproximadamente)
DELETE FROM `variante_atributos`;

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
