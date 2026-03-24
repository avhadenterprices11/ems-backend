import { IsString, IsOptional, IsBoolean, IsArray, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFormFieldDto {
  @IsString()
  type!: string;

  @IsString()
  label!: string;

  @IsBoolean()
  @IsOptional()
  required?: boolean;

  @IsString()
  @IsOptional()
  placeholder?: string;

  @IsOptional()
  validation_rules?: any;

  @IsBoolean()
  @IsOptional()
  is_pii?: boolean;

  @IsOptional()
  editable_by?: any;

  @IsOptional()
  order?: number;
}

export class CreateWorkflowStageDto {
  @IsString()
  name!: string;

  @IsOptional()
  roles?: any;

  @IsBoolean()
  @IsOptional()
  approval_required?: boolean;

  @IsOptional()
  order?: number;
}

export class CreateFormDto {
  @IsString()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  type!: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  owner?: string;

  @IsBoolean()
  @IsOptional()
  workflow_enabled?: boolean;

  @IsString()
  @IsOptional()
  assignment_type?: string;

  @IsOptional()
  assignment_config?: any;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldDto)
  @IsOptional()
  fields?: CreateFormFieldDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkflowStageDto)
  @IsOptional()
  stages?: CreateWorkflowStageDto[];
}

export class UpdateFormDto extends CreateFormDto {}
