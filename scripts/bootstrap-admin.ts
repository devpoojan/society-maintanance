import { createUserWithMobile } from '../src/lib/auth/service';

async function bootstrap() {
  const fullName = process.env.ADMIN_NAME || 'Chief Administrator';
  const mobile = process.env.ADMIN_MOBILE || '+919876543210';
  const password = process.env.ADMIN_PASSWORD || 'AdminPassword@123';
  const email = process.env.ADMIN_EMAIL || 'admin@society.local';

  console.log(`\n========================================`);
  console.log(`Society Admin Account Provisioning Tool`);
  console.log(`========================================`);
  console.log(`Name:   ${fullName}`);
  console.log(`Mobile: ${mobile}`);
  console.log(`Role:   ADMIN`);

  try {
    const adminUser = await createUserWithMobile({
      fullName,
      mobile,
      password,
      role: 'ADMIN',
      email,
      preferredLanguage: 'en',
    });

    console.log(`\n✔ Initial Administrator provisioned successfully!`);
    console.log(`UID: ${adminUser.uid}`);
    console.log(`Mobile: ${adminUser.mobileE164}`);
    console.log(`Status: ${adminUser.status}`);
    console.log(`========================================\n`);
    process.exit(0);
  } catch (err: any) {
    if (err.message?.includes('already registered')) {
      console.log(`\nℹ Notice: Administrator with mobile ${mobile} is already registered.`);
      process.exit(0);
    }
    console.error(`\n✖ Provisioning failed:`, err.message || err);
    process.exit(1);
  }
}

bootstrap();
