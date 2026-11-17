import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTaxSettings1763400000000 implements MigrationInterface {
  name = "CreateTaxSettings1763400000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.tables WHERE table_name = 'tax_settings'
        ) THEN
          CREATE TABLE tax_settings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            regime VARCHAR NOT NULL DEFAULT 'presumido',
            "simplesRate" DECIMAL(7,4) NOT NULL DEFAULT 0,
            "irpjPresumptionPct" DECIMAL(7,4) NOT NULL DEFAULT 32,
            "csllPresumptionPct" DECIMAL(7,4) NOT NULL DEFAULT 32,
            "pisRate" DECIMAL(7,4) NOT NULL DEFAULT 0.65,
            "cofinsRate" DECIMAL(7,4) NOT NULL DEFAULT 3,
            "issRate" DECIMAL(7,4) NOT NULL DEFAULT 5,
            "irpjRate" DECIMAL(7,4) NOT NULL DEFAULT 15,
            "irpjAdditionalRate" DECIMAL(7,4) NOT NULL DEFAULT 10,
            "irpjAdditionalMonthlyThreshold" DECIMAL(15,2) NOT NULL DEFAULT 20000,
            "csllRate" DECIMAL(7,4) NOT NULL DEFAULT 9,
            "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
          );
          INSERT INTO tax_settings (regime) VALUES ('presumido');
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS tax_settings`);
  }
}
