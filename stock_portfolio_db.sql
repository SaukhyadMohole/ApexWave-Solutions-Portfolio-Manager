-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: stock_portfolio_db
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `stocks`
--

DROP TABLE IF EXISTS `stocks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stocks` (
  `stock_id` int NOT NULL AUTO_INCREMENT,
  `stock_symbol` varchar(10) NOT NULL,
  `stock_name` varchar(100) NOT NULL,
  `current_price` decimal(10,2) NOT NULL,
  `market_cap` varchar(50) DEFAULT NULL,
  `sector` varchar(50) DEFAULT NULL,
  `last_updated` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`stock_id`),
  UNIQUE KEY `stock_symbol` (`stock_symbol`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stocks`
--

LOCK TABLES `stocks` WRITE;
/*!40000 ALTER TABLE `stocks` DISABLE KEYS */;
INSERT INTO `stocks` VALUES (1,'RELIANCE','Reliance Industries Ltd',2450.50,'Large Cap','Energy','2025-10-23 17:50:20'),(2,'TCS','Tata Consultancy Services',3650.75,'Large Cap','IT','2025-10-23 17:50:20'),(3,'INFY','Infosys Ltd',1520.30,'Large Cap','IT','2025-10-23 17:50:20'),(4,'HDFCBANK','HDFC Bank Ltd',1650.00,'Large Cap','Banking','2025-10-23 17:50:20'),(5,'ICICIBANK','ICICI Bank Ltd',985.25,'Large Cap','Banking','2025-10-23 17:50:20'),(6,'BHARTIARTL','Bharti Airtel Ltd',1175.80,'Large Cap','Telecom','2025-10-23 17:50:20'),(7,'ITC','ITC Ltd',425.60,'Large Cap','FMCG','2025-10-23 17:50:20'),(8,'WIPRO','Wipro Ltd',450.90,'Large Cap','IT','2025-10-23 17:50:20'),(9,'TATASTEEL','Tata Steel Ltd',135.40,'Large Cap','Steel','2025-10-23 17:50:20'),(10,'ASIANPAINT','Asian Paints Ltd',3250.00,'Large Cap','Consumer Goods','2025-10-23 17:50:20');
/*!40000 ALTER TABLE `stocks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transactions`
--

DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `transaction_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `stock_id` int NOT NULL,
  `transaction_type` enum('BUY','SELL') NOT NULL,
  `quantity` int NOT NULL,
  `price_per_unit` decimal(10,2) NOT NULL,
  `total_amount` decimal(15,2) NOT NULL,
  `transaction_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`transaction_id`),
  KEY `user_id` (`user_id`),
  KEY `stock_id` (`stock_id`),
  CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `transactions_ibfk_2` FOREIGN KEY (`stock_id`) REFERENCES `stocks` (`stock_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `transactions_chk_1` CHECK ((`quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transactions`
--

LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
INSERT INTO `transactions` VALUES (1,1,1,'BUY',50,2400.00,120000.00,'2025-10-23 17:50:26'),(2,1,2,'BUY',30,3600.00,108000.00,'2025-10-23 17:50:26'),(3,1,4,'BUY',40,1600.00,64000.00,'2025-10-23 17:50:26'),(4,2,1,'BUY',100,2450.00,245000.00,'2025-10-23 17:50:26'),(5,2,3,'BUY',80,1500.00,120000.00,'2025-10-23 17:50:26'),(6,2,5,'BUY',150,980.00,147000.00,'2025-10-23 17:50:26'),(7,2,1,'SELL',20,2450.50,49010.00,'2025-10-23 17:50:26'),(8,3,6,'BUY',60,1170.00,70200.00,'2025-10-23 17:50:26'),(9,3,7,'BUY',200,420.00,84000.00,'2025-10-23 17:50:26'),(10,3,8,'BUY',100,445.00,44500.00,'2025-10-23 17:50:26'),(11,4,2,'BUY',80,3650.00,292000.00,'2025-10-23 17:50:26'),(12,4,4,'BUY',120,1650.00,198000.00,'2025-10-23 17:50:26'),(13,4,9,'BUY',500,132.00,66000.00,'2025-10-23 17:50:26'),(14,4,10,'BUY',40,3200.00,128000.00,'2025-10-23 17:50:26'),(15,4,7,'BUY',100,425.00,42500.00,'2025-10-23 17:50:26'),(16,5,3,'BUY',70,1520.00,106400.00,'2025-10-23 17:50:26'),(17,5,5,'BUY',100,985.00,98500.00,'2025-10-23 17:50:26'),(18,5,8,'BUY',80,450.90,36072.00,'2025-10-23 17:50:26'),(19,5,3,'SELL',20,1520.30,30406.00,'2025-10-23 17:50:26');
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `registration_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `account_balance` decimal(15,2) DEFAULT '0.00',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Rajesh Kumar','rajesh.kumar@email.com','9876543210','2025-10-23 17:50:07',500000.00),(2,'Priya Sharma','priya.sharma@email.com','9876543211','2025-10-23 17:50:07',750000.00),(3,'Amit Patel','amit.patel@email.com','9876543212','2025-10-23 17:50:07',300000.00),(4,'Sneha Reddy','sneha.reddy@email.com','9876543213','2025-10-23 17:50:07',1000000.00),(5,'Vikram Singh','vikram.singh@email.com','9876543214','2025-10-23 17:50:07',450000.00);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-10-24  1:02:26
