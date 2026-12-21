-- =============================================================
-- MEHER HANDLOOM — Seed Data v2.0
-- Run AFTER schema.sql
-- =============================================================

USE `meher_handloom`;

-- =============================================================
-- CATEGORIES
-- =============================================================
INSERT IGNORE INTO `categories` (`id`,`name`,`slug`,`description`,`sort_order`,`is_active`) VALUES
(1,'Sambalpuri Sarees','sambalpuri-sarees','Iconic double-ikat woven sarees from the master weavers of western Odisha. GI-tagged textile heritage.',1,1),
(2,'Cotton Sarees','cotton-sarees','Lightweight handloom cotton sarees for every occasion — office, daily wear, and festivals.',2,1),
(3,'Silk Sarees','silk-sarees','Luxurious handwoven silk sarees with rich texture, natural sheen, and timeless elegance.',3,1),
(4,'Dress Sets','dress-sets','Elegant handloom dress sets and dress materials in authentic Odisha weave patterns.',4,1),
(5,'Fabrics','fabrics','Premium handwoven fabrics sold by the metre — perfect for custom garments, blouses and home décor.',5,1);

-- =============================================================
-- PRODUCTS (12 products matching the frontend demo data)
-- =============================================================
INSERT IGNORE INTO `products`
  (`id`,`category_id`,`name`,`slug`,`sku`,`description`,`short_desc`,`fabric`,`color`,`weave_type`,`price`,`original_price`,`discount_pct`,`stock_qty`,`avg_rating`,`review_count`,`is_active`,`is_featured`,`is_new_arrival`,`is_bestseller`)
VALUES
(1, 1,'Pasapali Sambalpuri Saree','pasapali-sambalpuri-saree','SAM001',
 'An authentic handwoven Sambalpuri saree featuring the iconic Pasapali (chess-board) ikat pattern crafted by skilled weavers of Odisha.',
 'Iconic Pasapali ikat pattern. GI-tagged. Handwoven by Bargarh artisans.',
 'Cotton-Silk Blend','Red & Black','Ikat',4200.00,5000.00,16,25,4.80,124,1,1,0,1),

(2, 1,'Bomkai Sambalpuri Saree','bomkai-sambalpuri-saree','SAM002',
 'A stunning Bomkai Sambalpuri saree with intricate temple motifs and traditional floral patterns from the looms of Sonepur.',
 'Bomkai weave with temple motifs. Handloom from Sonepur.',
 'Cotton','Blue & Gold','Extra-weft',3800.00,4500.00,16,18,4.60,89,1,1,1,1),

(3, 1,'Bapta Sambalpuri Silk Saree','bapta-sambalpuri-silk-saree','SAM003',
 'Premium Bapta Sambalpuri saree in pure mulberry silk with double-ikat weaving technique — a masterpiece of Odisha textile heritage.',
 'Pure mulberry silk. Double-ikat weave. Premium festive choice.',
 'Mulberry Silk','Maroon & Gold','Ikat Double',7500.00,8800.00,15,10,4.90,56,1,1,0,1),

(4, 2,'Ikkat Cotton Saree','ikkat-cotton-saree','COT001',
 'Soft handloom cotton saree with fresh ikkat patterns, perfect for daily wear and office.',
 'Soft ikkat cotton. Daily-wear comfort. Handspun.',
 'Handspun Cotton','Green & White','Plain Weave',1850.00,2200.00,16,42,4.50,203,1,1,0,1),

(5, 2,'Khadi Cotton Tant Saree','khadi-cotton-tant-saree','COT002',
 'Pure hand-spun Khadi cotton saree with natural softness and breathability.',
 'Hand-spun Khadi. Natural comfort. Eco-friendly.',
 'Khadi Cotton','Off White','Hand-spun',1400.00,NULL,0,30,4.30,97,1,0,1,0),

(6, 3,'Tussar Silk Saree','tussar-silk-saree','SLK001',
 'Luxurious raw Tussar silk saree with natural sheen and hand-embroidered motifs along the border.',
 'Raw Tussar silk. Natural sheen. Hand-embroidered border.',
 'Raw Tussar Silk','Cream & Gold','Hand-woven',5500.00,6500.00,15,15,4.70,78,1,1,0,0),

(7, 3,'Kosa Silk Saree','kosa-silk-saree','SLK002',
 'Authentic Chhattisgarh Kosa silk saree with its distinctive texture and earthy tones.',
 'Authentic Kosa silk. Earthy tones. Limited stock.',
 'Kosa Silk','Rust & Green','Hand-woven',6800.00,7800.00,13,0,4.80,45,1,0,0,0),

(8, 4,'Handloom Cotton Dress Set','handloom-cotton-dress-set','DRS001',
 'A beautiful three-piece handloom cotton dress set with kurta, pant, and dupatta in traditional Odisha weave patterns.',
 'Three-piece: kurta, pant, dupatta. Odisha weave patterns.',
 'Handloom Cotton','Teal & White','Plain',2200.00,2800.00,21,22,4.60,134,1,0,1,1),

(9, 4,'Sambalpuri Printed Dress Material','sambalpuri-printed-dress-material','DRS002',
 'Vibrant Sambalpuri motif printed dress material for custom stitching to your style.',
 'Sambalpuri motif print. Custom stitching ready.',
 'Cotton-Linen','Orange & Black','Printed',1750.00,2000.00,13,35,4.40,67,1,0,0,0),

(10, 5,'Handloom Cotton Fabric Per Meter','handloom-cotton-fabric-per-meter','FAB001',
 'Premium quality handloom cotton fabric available per meter. Ideal for blouses, dupattas and custom garments.',
 'Per-metre pricing. Premium handloom cotton.',
 'Handloom Cotton','Natural/Assorted','Plain/Striped',350.00,420.00,17,100,4.50,189,1,0,0,0),

(11, 5,'Ikat Fabric Roll','ikat-fabric-roll','FAB002',
 'Beautiful ikat-woven fabric available by the meter. Perfect for salwar material, blouses, and home décor.',
 'Ikat weave. Per-metre. Versatile.',
 'Cotton-Silk','Multi-colour','Ikat',650.00,750.00,13,50,4.60,72,1,0,0,0),

(12, 1,'Dongria Cotton Sambalpuri Saree','dongria-cotton-sambalpuri-saree','SAM004',
 'Nature-inspired Dongria pattern Sambalpuri saree with earthy tones and tribal motifs.',
 'Dongria tribal pattern. Earthy tones. Cotton.',
 'Cotton','Forest Green & Red','Tie-dye Ikat',2900.00,3500.00,17,20,4.50,61,1,0,0,1);

-- =============================================================
-- PRODUCT IMAGES (Local authentic Sambalpuri Ikat images)
-- =============================================================
INSERT IGNORE INTO `product_images` (`product_id`,`image_url`,`alt_text`,`sort_order`,`is_primary`) VALUES
(1,'assets/images/products/pasapali-sambalpuri.jpg','Pasapali Sambalpuri Saree front view',0,1),
(1,'assets/images/products/sambalpuri-ikat-detail.jpg','Pasapali Sambalpuri Saree detail',1,0),
(2,'assets/images/products/bomkai-sambalpuri.jpg','Bomkai Sambalpuri Saree',0,1),
(3,'assets/images/products/sambalpuri-heritage-silk.jpg','Bapta Sambalpuri Silk Saree',0,1),
(4,'assets/images/products/saktapar-sambalpuri.jpg','Ikkat Cotton Saree',0,1),
(5,'assets/images/products/sambalpuri-ikat-detail.jpg','Sambalpuri Cotton Saree',0,1),
(6,'assets/images/products/tussar-sambalpuri-silk.jpg','Tussar Sambalpuri Silk Saree',0,1),
(7,'assets/images/products/sambalpuri-heritage-silk.jpg','Sambalpuri Heritage Silk Saree',0,1),
(8,'assets/images/products/bomkai-extra-weft.jpg','Sambalpuri Handloom Cotton Dress Set',0,1),
(9,'assets/images/products/sambalpuri-loom-weave.jpg','Sambalpuri Dress Material',0,1),
(10,'assets/images/products/sambalpuri-handloom-fabric.jpg','Sambalpuri Handloom Cotton Fabric',0,1),
(11,'assets/images/products/sambalpuri-ikat-detail.jpg','Sambalpuri Ikat Fabric Roll',0,1),
(12,'assets/images/products/dongria-sambalpuri.jpg','Dongria Sambalpuri Saree',0,1);

-- =============================================================
-- COUPONS
-- =============================================================
INSERT IGNORE INTO `coupons` (`code`,`type`,`value`,`min_order`,`max_discount`,`max_uses`,`is_active`) VALUES
('MEHER10',  'percentage', 10.00,  500.00, 500.00,  NULL, 1),
('ODISHA15', 'percentage', 15.00, 1000.00, 750.00,  NULL, 1),
('FIRST20',  'percentage', 20.00,  800.00, 600.00,  500,  1),
('HANDLOOM', 'percentage', 12.00,  600.00, 400.00,  NULL, 1),
('FLAT100',  'fixed',     100.00,  999.00,    NULL,  200,  1);

-- =============================================================
-- PINCODE ZONES (sample serviceable pincodes in Odisha)
-- =============================================================
INSERT IGNORE INTO `pincode_zones` (`pincode`,`city`,`state`,`is_serviceable`,`delivery_days`) VALUES
('751001','Bhubaneswar','Odisha',1,3),
('751002','Bhubaneswar','Odisha',1,3),
('751003','Bhubaneswar','Odisha',1,3),
('753001','Cuttack','Odisha',1,3),
('768001','Sambalpur','Odisha',1,4),
('769001','Rourkela','Odisha',1,4),
('756001','Balasore','Odisha',1,4),
('757001','Baripada','Odisha',1,4),
('759100','Angul','Odisha',1,5),
('758001','Keonjhar','Odisha',1,5),
('760001','Berhampur','Odisha',1,4),
('400001','Mumbai','Maharashtra',1,6),
('110001','New Delhi','Delhi',1,5),
('700001','Kolkata','West Bengal',1,5),
('560001','Bangalore','Karnataka',1,6),
('600001','Chennai','Tamil Nadu',1,6),
('500001','Hyderabad','Telangana',1,6),
('380001','Ahmedabad','Gujarat',1,6),
('302001','Jaipur','Rajasthan',1,7),
('226001','Lucknow','Uttar Pradesh',1,6);
