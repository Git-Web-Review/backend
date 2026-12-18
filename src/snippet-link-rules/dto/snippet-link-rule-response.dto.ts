import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { SnippetLinkRule } from "@prisma/client";

export class SnippetLinkRuleResponseDto implements SnippetLinkRule {
  @ApiProperty()
  id!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  label!: string | null;

  @ApiProperty({ example: "^(?<PROJECT>[^/]+/[^/]+?)(?:\\.git)?/?$" })
  regex!: string;

  @ApiProperty({
    example:
      "http://scm.example.test/${PROJECT}/tree/${PATH}?id=${REF}#n${LINE}",
  })
  linkTemplate!: string;

  @ApiProperty()
  enabled!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
