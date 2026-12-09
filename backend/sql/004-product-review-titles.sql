ALTER TABLE corebyte_dolibar.corebyte_product_reviews
  ADD COLUMN title VARCHAR(120) NOT NULL DEFAULT '' AFTER rating;
