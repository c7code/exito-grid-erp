import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';

@Entity('purchase_requests')
export class PurchaseRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  proposalId: string;

  @Column({ unique: true })
  token: string;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  buyerName: string;

  // Se true, o comprador ve o valor orcado (unitario) como referencia. Padrao: oculto.
  @Column({ default: false })
  showReferencePrice: boolean;

  // open = comprador preenchendo | done = comprador concluiu | closed = encerrado (somente leitura)
  @Column({ default: 'open' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @OneToMany(() => PurchaseRequestItem, (i) => i.request)
  items: PurchaseRequestItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('purchase_request_items')
export class PurchaseRequestItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  requestId: string;

  @ManyToOne(() => PurchaseRequest, (r) => r.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requestId' })
  request: PurchaseRequest;

  @Column({ nullable: true })
  proposalItemId: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ nullable: true })
  unit: string;

  @Column({ type: 'decimal', precision: 15, scale: 4, default: 1 })
  quantity: number;

  // Preço de venda orçado (unitário) - NUNCA exposto no link público
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  soldUnitPrice: number;

  // Preço de custo unitário informado pelo comprador
  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  costUnitPrice: number;

  @Column({ nullable: true })
  supplier: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ default: false })
  bought: boolean;

  // Item avulso adicionado pelo comprador (nao existe na proposta)
  @Column({ default: false })
  addedByBuyer: boolean;

  // Categoria livre (Material, Serviço, Operação, Insumo ou qualquer nome)
  @Column({ nullable: true })
  category: string;

  // Quando o item avulso detalha um item generico da proposta
  @Column({ nullable: true })
  linkedItemId: string;

  @Column({ default: 0 })
  sortOrder: number;
}
