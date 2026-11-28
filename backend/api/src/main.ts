import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import {SwaggerModule, DocumentBuilder } from "@nestjs/swagger"
import cookieParser from 'cookie-parser';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js'
import { ValidationPipe } from '@nestjs/common';


async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  const configService = app.get(ConfigService);

  app.use(cookieParser());
  const configuredCorsOrigins = configService
    .get<string>('CORS_ORIGINS')
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const corsOrigins = configuredCorsOrigins?.length
    ? configuredCorsOrigins
    : ['http://localhost:5180', 'http://localhost:5181', 'http://localhost:5173'];
  const isProduction = configService.get<string>('NODE_ENV') === 'production';
  if (!isProduction) {
    corsOrigins.push('http://localhost:5174');
  }
  const allowedCorsOrigins = new Set(
    corsOrigins.map((origin) => origin.replace(/\/+$/, '')),
  );
  const quickTunnelOrigin = /^https:\/\/[a-z\d-]+\.trycloudflare\.com$/i;

  const corsOptions = {
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      const allowed =
        !origin ||
        allowedCorsOrigins.has(origin) ||
        (!isProduction && quickTunnelOrigin.test(origin));
      callback(null, allowed);
    },
    credentials: true,
  };
  app.enableCors(corsOptions);

  app.setGlobalPrefix("/api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:true,
      forbidNonWhitelisted:true,
      transform:true
    })
  )
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('TapNPay API')
    .setDescription('Student wallet, terminal, payment, and admin APIs')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument);
  
  await app.listen(process.env.PORT ?? 3000);   //main Port Url enable later still on testing
  // await app.listen(4000, "0.0.0.0");   //main Port Url enable later still on testing



}
await bootstrap();
