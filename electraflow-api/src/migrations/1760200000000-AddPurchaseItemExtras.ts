import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPurchaseItemExtras1760200000000 implements MigrationInterface {
  name = "AddPurchaseItemExtras1760200000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE purchase_request_items ADD COLUMN IF NOT EXISTS "addedByBuyer" BOOLEAN NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE purchase_request_items ADD COLUMN IF NOT EXISTS category VARCHAR`);
    await queryRunner.query(`ALTER TABLE purchase_request_items ADD COLUMN IF NOT EXISTS "linkedItemId" UUID`);
  }

  async down(): Promise<void> {}
}
