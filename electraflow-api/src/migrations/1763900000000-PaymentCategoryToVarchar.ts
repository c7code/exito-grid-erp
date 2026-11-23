import { MigrationInterface, QueryRunner } from "typeorm";

export class PaymentCategoryToVarchar1763900000000 implements MigrationInterface {
  name = "PaymentCategoryToVarchar1763900000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    // Converte payments.category (enum) em varchar para aceitar categorias personalizadas.
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'payments' AND column_name = 'category' AND data_type = 'USER-DEFINED'
        ) THEN
          ALTER TABLE payments ALTER COLUMN category TYPE VARCHAR USING category::text;
        END IF;
      END $$;
    `);
  }

  async down(): Promise<void> {
    // sem rollback: varchar e compativel com os valores antigos do enum
  }
}
