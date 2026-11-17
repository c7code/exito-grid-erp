import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn } from 'typeorm';

export type TaxRegime = 'simples' | 'presumido' | 'real';

/** Configuracao tributaria da empresa (linha unica). Aliquotas editaveis. */
@Entity('tax_settings')
export class TaxSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', default: 'presumido' })
  regime: TaxRegime;

  // Simples Nacional
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 0 })
  simplesRate: number;

  // Presumido: percentuais de presuncao (servicos = 32%, obra/comercio = 8%)
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 32 })
  irpjPresumptionPct: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 32 })
  csllPresumptionPct: number;

  // Aliquotas (Presumido: PIS/COFINS cumulativo; Real: nao cumulativo 1,65 / 7,6)
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 0.65 })
  pisRate: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 3 })
  cofinsRate: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 5 })
  issRate: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 15 })
  irpjRate: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 10 })
  irpjAdditionalRate: number;
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 20000 })
  irpjAdditionalMonthlyThreshold: number;
  @Column({ type: 'decimal', precision: 7, scale: 4, default: 9 })
  csllRate: number;

  @UpdateDateColumn()
  updatedAt: Date;
}

