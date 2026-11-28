import { Injectable } from '@nestjs/common';
import { count, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { paymentTransaction, student, studentWallet } from '../db/schema.js';

@Injectable()
export class AdminService {
  async getStudents() {
    return db
      .select({
        id: student.id,
        matricId: student.matric_id,
        name: student.fullname,
        email: student.email,
        department: student.department,
        faculty: student.faculty,
        level: student.level,
        isVerified: student.isVerified,
        walletBalance: studentWallet.walletBalanace,
        createdAt: student.createdAt,
      })
      .from(student)
      .leftJoin(studentWallet, eq(studentWallet.userId, student.id))
      .orderBy(desc(student.createdAt));
  }

  async getPaymentTransactions() {
    return db
      .select({
        id: paymentTransaction.id,
        userId: paymentTransaction.userId,
        studentName: student.fullname,
        matricId: student.matric_id,
        amountKobo: paymentTransaction.amountKobo,
        currency: paymentTransaction.currency,
        reference: paymentTransaction.reference,
        providerPaymentId: paymentTransaction.providerPaymentId,
        status: paymentTransaction.status,
        paidAt: paymentTransaction.paidAt,
        createdAt: paymentTransaction.createdAt,
      })
      .from(paymentTransaction)
      .leftJoin(student, eq(student.id, paymentTransaction.userId))
      .orderBy(desc(paymentTransaction.createdAt));
  }

  async getOverview() {
    const [[studentCount], [paymentSummary]] = await Promise.all([
      db.select({ totalStudents: count() }).from(student),
      db.select({
        totalPayments: count(),
        successfulPayments: sql<number>`count(*) filter (where ${paymentTransaction.status} = 'success')::int`,
        pendingPayments: sql<number>`count(*) filter (where ${paymentTransaction.status} = 'pending')::int`,
        successfulAmountKobo: sql<string>`coalesce(sum(case when ${paymentTransaction.status} = 'success' then ${paymentTransaction.amountKobo} else 0 end), 0)::text`,
      }).from(paymentTransaction),
    ]);

    return {
      totalStudents: studentCount.totalStudents,
      ...paymentSummary,
    };
  }
}
