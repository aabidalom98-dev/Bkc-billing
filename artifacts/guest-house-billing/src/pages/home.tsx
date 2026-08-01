import { Link } from 'wouter';
import { FileText, FolderOpen, History, Settings } from 'lucide-react';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';

const actionCards = [
  {
    title: 'New Bill',
    description: 'Create a new guest invoice',
    icon: FileText,
    href: '/bills/new',
    testId: 'card-new-bill',
  },
  {
    title: 'Saved Bills',
    description: 'View and manage all bills',
    icon: FolderOpen,
    href: '/bills',
    testId: 'card-saved-bills',
  },
  {
    title: 'Guest History',
    description: 'Search past guest records',
    icon: History,
    href: '/bills?status=saved',
    testId: 'card-guest-history',
  },
  {
    title: 'Settings',
    description: 'Configure guest house details',
    icon: Settings,
    href: '/settings',
    testId: 'card-settings',
  },
];

export default function Home() {
  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-3 tracking-tight">
              Welcome to Guest House Billing
            </h1>
            <p className="text-muted-foreground text-lg">
              Premium invoicing for luxury hospitality
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {actionCards.map((card) => (
              <Link key={card.href} href={card.href}>
                <Card
                  className="hover-elevate cursor-pointer transition-all duration-200 h-full"
                  data-testid={card.testId}
                >
                  <CardContent className="p-8">
                    <div className="flex flex-col items-center text-center gap-4">
                      <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center">
                        <card.icon className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold mb-2">{card.title}</h3>
                        <p className="text-muted-foreground">{card.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
