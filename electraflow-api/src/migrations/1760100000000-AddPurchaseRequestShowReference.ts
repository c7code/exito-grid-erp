import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPurchaseRequestShowReference1760100000000 implements MigrationInterface {
  name = "AddPurchaseRequestShowReference1760100000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE purchase_requests ADD COLUMN IF NOT EXISTS "showReferencePrice" BOOLEAN NOT NULL DEFAULT false`);
  }

  async down(): Promise<void> {}
}
