import { IsInt, Max, Min } from 'class-validator';

export class InitializeTransactionDto {
  @IsInt()
  @Min(100)
  @Max(9_999_999)
  amountKobo!: number;
}
