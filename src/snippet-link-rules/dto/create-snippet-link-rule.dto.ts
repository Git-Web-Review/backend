import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateSnippetLinkRuleDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: "scm (cgit)",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string | null;

  @ApiProperty({ example: "^(?<PROJECT>[^/]+/[^/]+?)(?:\\.git)?/?$" })
  @IsString()
  @MaxLength(1000)
  regex!: string;

  @ApiProperty({
    example:
      "http://scm.example.test/${PROJECT}/tree/${PATH}?id=${REF}#n${LINE}",
  })
  @IsString()
  @MaxLength(2000)
  linkTemplate!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
