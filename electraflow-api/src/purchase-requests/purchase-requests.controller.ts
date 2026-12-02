import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PurchaseRequestsService } from './purchase-requests.service';

@Controller('purchase-requests')
@UseGuards(JwtAuthGuard)
export class PurchaseRequestsController {
  constructor(private readonly service: PurchaseRequestsService) {}

  @Post()
  create(@Body() body: { proposalId: string; buyerName?: string; showReferencePrice?: boolean }) {
    return this.service.create(body.proposalId, body.buyerName, body.showReferencePrice);
  }

  @Get('by-proposal/:proposalId')
  listByProposal(@Param('proposalId') proposalId: string) {
    return this.service.listByProposal(proposalId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id/settings')
  setSettings(@Param('id') id: string, @Body() body: { showReferencePrice?: boolean; buyerName?: string }) {
    return this.service.setSettings(id, body);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.service.setStatus(id, body.status);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}

// Link público para o comprador (sem login)
@Controller('purchase-link')
export class PurchaseLinkPublicController {
  constructor(private readonly service: PurchaseRequestsService) {}

  @Get(':token')
  get(@Param('token') token: string) {
    return this.service.publicGet(token);
  }

  @Post(':token/items')
  addItem(@Param('token') token: string, @Body() body: any) {
    return this.service.publicAddItem(token, body || {});
  }

  @Delete(':token/items/:itemId')
  deleteItem(@Param('token') token: string, @Param('itemId') itemId: string) {
    return this.service.publicDeleteItem(token, itemId);
  }

  @Patch(':token/items/:itemId')
  updateItem(@Param('token') token: string, @Param('itemId') itemId: string, @Body() body: any) {
    return this.service.publicUpdateItem(token, itemId, body || {});
  }

  @Post(':token/finish')
  finish(@Param('token') token: string) {
    return this.service.publicFinish(token);
  }
}
