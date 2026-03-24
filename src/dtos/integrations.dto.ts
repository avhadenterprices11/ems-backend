import { IsString, IsEnum, IsBoolean, IsOptional, IsObject, IsNumber } from 'class-validator';
import { IntegrationType, Provider } from '../services/integrations.service';

export class UpsertIntegrationDto {
  @IsOptional()
  @IsNumber()
  event_id?: number | null;

  @IsString()
  integration_type!: IntegrationType;

  @IsString()
  provider!: Provider;

  @IsBoolean()
  @IsOptional()
  is_enabled: boolean = false;

  @IsObject()
  config: any = {};
}

export class TestEmailDto {
  @IsString()
  to!: string;

  @IsString()
  subject!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsNumber()
  event_id?: number;
}
