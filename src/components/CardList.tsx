import Image from "next/image";
import { Card, CardContent, CardFooter, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";

const popularProducts = [
  {
    id: 1,
    name: "Adidas CoreFit T-Shirt",
    price: 39.9,
    images: { gray: "/products/1g.png" },
  },
  {
    id: 2,
    name: "Puma Ultra Warm Zip",
    price: 59.9,
    images: { gray: "/products/2g.png" },
  },
  {
    id: 3,
    name: "Nike Air Essentials Pullover",
    price: 69.9,
    images: { green: "/products/3gr.png" },
  },
  {
    id: 4,
    name: "Nike Dri Flex T-Shirt",
    price: 29.9,
    images: { white: "/products/4w.png" },
  },
  {
    id: 5,
    name: "Under Armour StormFleece",
    price: 49.9,
    images: { red: "/products/5r.png" },
  },
];

const latestTransactions = [
  {
    id: 1,
    title: "Order Payment",
    badge: "John Doe",
    image:
      "https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&w=800",
    count: 1400,
  },
  {
    id: 2,
    title: "Order Payment",
    badge: "Jane Smith",
    image:
      "https://images.pexels.com/photos/4969918/pexels-photo-4969918.jpeg?auto=compress&cs=tinysrgb&w=800",
    count: 2100,
  },
  {
    id: 3,
    title: "Order Payment",
    badge: "Michael Johnson",
    image:
      "https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=800",
    count: 1300,
  },
  {
    id: 4,
    title: "Order Payment",
    badge: "Lily Adams",
    image:
      "https://images.pexels.com/photos/712513/pexels-photo-712513.jpeg?auto=compress&cs=tinysrgb&w=800",
    count: 2500,
  },
  {
    id: 5,
    title: "Order Payment",
    badge: "Sam Brown",
    image:
      "https://images.pexels.com/photos/1680175/pexels-photo-1680175.jpeg?auto=compress&cs=tinysrgb&w=800",
    count: 1400,
  },
];

const CardList = ({ title }: { title: string }) => {
  const isProduct = title === "Popular Products";
  const list = isProduct ? popularProducts : latestTransactions;

  return (
    <div className="h-full flex flex-col">
      <h1 className="text-lg font-medium mb-4">{title}</h1>

      <div className="flex flex-col gap-2 overflow-y-auto pr-1 max-h-[400px] scrollbar-thin scrollbar-thumb-muted">
        {list.map((item) => (
          <Card key={item.id} className="p-3">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-md overflow-hidden relative">
                <Image
                  src={
                    isProduct
                      ? Object.values(item.images)[0] || ""
                      : (item.image as string)
                  }
                  alt={item.name || item.title}
                  fill
                  className="object-cover"
                />
              </div>

              <CardContent className="flex-1 p-0 min-w-0">
                <CardTitle className="text-sm font-medium truncate">
                  {isProduct ? item.name : item.title}
                </CardTitle>
                {!isProduct && (
                  <Badge variant="secondary" className="text-xs mt-1">
                    {item.badge}
                  </Badge>
                )}
              </CardContent>

              <CardFooter className="p-0 text-sm text-muted-foreground">
                ${isProduct ? item.price : item.count / 1000}K
              </CardFooter>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CardList;
