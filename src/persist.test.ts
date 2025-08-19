import { Entity, MikroORM, PrimaryKey, Property } from "@mikro-orm/sqlite";

@Entity()
class Person {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;
}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ":memory:",
    entities: [Person],
    debug: ["query", "query-params"],
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refreshDatabase();
});

afterAll(async () => {
  await orm.close(true);
});

describe("em.persist()", () => {
  it("entity managed via em.persist() should be editable after em.flush()", async () => {
    const em1 = orm.em.fork();
    em1.create(Person, { id: 0, name: "John Doe" });
    await em1.flush();
    const personFromEm1 = await em1.findOneOrFail(Person, { id: 0 });

    const em2 = orm.em.fork();
    em2.persist(personFromEm1);
    await em2.flush(); // if we delete this line, the test passes
    personFromEm1.name = "Jane Doe";
    await em2.flush();

    const person2 = await orm.em.findOneOrFail(Person, { id: 0 });
    expect(person2.name).toBe("Jane Doe");
  });
});
