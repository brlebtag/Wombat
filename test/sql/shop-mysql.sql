-- A shop, as mysqldump writes it.
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
CREATE DATABASE IF NOT EXISTS `shop`;
USE `shop`;

DROP TABLE IF EXISTS `customers`;
CREATE TABLE `customers` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `key` varchar(32) DEFAULT NULL COMMENT 'an API key',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `by_date` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int unsigned NOT NULL,
  `state` enum('new','paid','sent') NOT NULL DEFAULT 'new',
  `total` decimal(10,2) NOT NULL DEFAULT '0.00',
  PRIMARY KEY (`id`),
  KEY `fk_customer` (`customer_id`),
  FULLTEXT KEY `notes` (`state`),
  CONSTRAINT `fk_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `positive_total` CHECK ((`total` >= 0))
) ENGINE=InnoDB;

DELIMITER ;;
CREATE TRIGGER `touch` BEFORE UPDATE ON `orders` FOR EACH ROW BEGIN
  SET NEW.total = NEW.total; -- a ; inside the trigger
END ;;
DELIMITER ;

/*!50001 CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `big_orders` AS select `o`.`id` AS `id`,`c`.`email` AS `email`,`o`.`total` AS `total` from (`shop`.`orders` `o` join `shop`.`customers` `c` on((`c`.`id` = `o`.`customer_id`))) where (`o`.`total` > 1000) */;
INSERT INTO `customers` VALUES (1,'a@b.c',NULL,'2026-01-01 00:00:00');
